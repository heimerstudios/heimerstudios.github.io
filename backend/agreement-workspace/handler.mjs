import { AgreementError, book, maxBytes, prepareSave } from "./validation.mjs";

const origin = "https://heimerstudios.github.io";
const bucketName = "heimer-agreements-v1";
const filename = (n) => "rev-" + String(n).padStart(12, "0") + ".json";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  Vary: "Origin",
};
const reply = (status, body) => Response.json(body, { status, headers });

// Both checks use the caller's token. heimer_edits RLS requires the confirmed
// studio owner and a live session. Never use a privileged client for this query.
export async function authorize(client, token) {
  const session = await client.auth.getUser(token);
  if (session.error || !session.data?.user?.email_confirmed_at) return false;
  const result = await client.from("heimer_edits").select("id").eq("id", 1).maybeSingle();
  return !result.error && result.data?.id === 1;
}

async function privateBucket(storage) {
  let result = await storage.getBucket(bucketName);
  if (result.error) {
    if (
      Number(result.error.statusCode ?? result.error.status) !== 404 &&
      !/bucket not found/i.test(result.error.message)
    )
      throw result.error;
    await storage.createBucket(bucketName, {
      public: false,
      fileSizeLimit: maxBytes,
      allowedMimeTypes: ["application/json"],
    });
    // A second authorized tab can win the bootstrap race. Always re-read the flag.
    result = await storage.getBucket(bucketName);
  }
  if (result.error || result.data?.id !== bucketName || result.data.public !== false)
    throw new Error("Private storage unavailable");
  return storage.from(bucketName);
}

export async function load(files) {
  const listed = await files.list("", { limit: 1, sortBy: { column: "name", order: "desc" } });
  if (listed.error || !Array.isArray(listed.data)) throw new Error("Cannot list private revisions");
  if (!listed.data.length) return null;
  const name = listed.data[0].name;
  if (!/^rev-\d{12}\.json$/.test(name)) throw new Error("Unexpected revision");
  const result = await files.download(name);
  if (result.error || !result.data || result.data.size > maxBytes)
    throw new Error("Cannot read revision");
  const current = book.parse(JSON.parse(await result.data.text()));
  if (filename(current.revision) !== name) throw new Error("Invalid revision");
  return current;
}
async function save(files, current, input) {
  const { data, json } = prepareSave(input, current);
  // Create-only objects give simultaneous writers the same destination.
  // Storage rejects the second write instead of silently losing the first.
  const { error } = await files.upload(filename(data.revision), new TextEncoder().encode(json), {
    contentType: "application/json",
    cacheControl: "0",
    upsert: false,
  });
  if (error) {
    if (
      Number(error.statusCode ?? error.status) === 409 ||
      /already exists|duplicate/i.test(error.message)
    )
      throw new AgreementError(
        "Another device saved first. Copy any unsaved text, then reload.",
        409,
      );
    throw error;
  }
  // Each snapshot contains the full template history. Retain the latest and the previous
  // snapshot. A cleanup failure cannot turn a successful save into a failed save.
  if (data.revision > 2) {
    try {
      await files.remove([filename(data.revision - 2)]);
    } catch {
      /* Retry is unnecessary for the committed save. */
    }
  }
  return data;
}

async function readPayload(req) {
  if (!req.headers.get("content-type")?.toLowerCase().startsWith("application/json"))
    throw new AgreementError("Expected JSON.", 415);
  const reader = req.body?.getReader();
  if (!reader) throw new AgreementError("Missing request.");
  let bytes = 0,
    raw = "";
  const decoder = new TextDecoder();
  for (;;) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > maxBytes + 128) {
      await reader.cancel();
      throw new AgreementError("The agreement workspace is too large.", 413);
    }
    raw += decoder.decode(value, { stream: true });
  }
  try {
    return JSON.parse(raw + decoder.decode());
  } catch {
    throw new AgreementError("Expected a JSON request.");
  }
}

export function handler({ owner, storage }) {
  return async (req) => {
    const site = req.headers.get("origin");
    if (site && site !== origin) return reply(403, { error: "Open the studio admin site." });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST") return reply(405, { error: "Use the agreement editor." });
    const token = /^Bearer ([^\s]+)$/i.exec(req.headers.get("authorization") ?? "")?.[1];
    if (!token) return reply(401, { error: "Sign in to the studio." });
    try {
      if (!(await owner(token)))
        return reply(403, { error: "Sign in with the studio owner account." });
      const input = await readPayload(req);
      if (input?.action !== "read" && input?.action !== "save")
        throw new AgreementError("Unknown agreement action.");
      const files = await privateBucket(storage());
      const current = await load(files);
      const workspace =
        input.action === "read" ? current : await save(files, current, input.workspace);
      return reply(200, { workspace });
    } catch (e) {
      if (e instanceof AgreementError) return reply(e.status, { error: e.message });
      return reply(503, {
        error: "Private agreement storage is unavailable. Retry before leaving the editor.",
      });
    }
  };
}

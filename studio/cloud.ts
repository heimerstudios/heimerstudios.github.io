import { createClient } from "@supabase/supabase-js";
import { site, type Catalog } from "../src/content/catalog";
import { catalogFrom, host, publishable, keyPattern, publishedRoot } from "../src/content/hosting";
import { mediaAliases } from "../src/lib/asset-url";
import { appliedMedia, type Workspace } from "./editor";

const privateBucket = "heimer-draft",
  publicBucket = "heimer-public";
const formats: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
// Mail apps often open a second tab. Share only the SDK's PKCE verifier
// between tabs on this origin. Signed-in sessions stay in sessionStorage.
function storeFor(key: string) {
  return key.endsWith("-code-verifier") ? localStorage : sessionStorage;
}
export const editorStorage = {
  getItem: (key: string) => storeFor(key).getItem(key),
  setItem: (key: string, value: string) => storeFor(key).setItem(key, value),
  removeItem: (key: string) => storeFor(key).removeItem(key),
};
export const cloud = createClient(host, publishable, {
  auth: {
    storage: editorStorage,
    storageKey: "heimer-studio-v1",
    detectSessionInUrl: false,
    flowType: "pkce",
  },
});
// Recovery is confined to a separate Supabase session in the current tab.
// A password-reset link must never open the editor as a side effect. The
// standalone Pages app can also receive a link opened by a mobile mail app.
export const recovery = createClient(host, publishable, {
  auth: {
    storage: sessionStorage,
    storageKey: "heimer-studio-reset-v1",
    detectSessionInUrl: false,
    autoRefreshToken: false,
    flowType: "implicit",
  },
});

export async function validateRecoveryOwner() {
  const { data, error } = await recovery
    .from("heimer_edits")
    .select("id")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  return data?.id === 1;
}

type Version = { name: string; content: Catalog };
let state: Workspace | undefined;
let versions: Version[] = [];
let ready = false;
async function ensureStorage() {
  if (ready) return;
  const { data, error } = await cloud.storage.listBuckets();
  if (error) throw error;
  for (const name of [privateBucket, publicBucket]) {
    if (data.some((b) => b.name === name)) continue;
    const result = await cloud.storage.createBucket(name, {
      public: name === publicBucket,
      fileSizeLimit: 52428800,
      allowedMimeTypes: Object.keys(formats),
    });
    if (result.error && !/already exists|duplicate/i.test(result.error.message)) throw result.error;
  }
  ready = true;
}
function keys(data: Catalog) {
  return [
    ...new Set(
      data.media
        .flatMap((a) => [a.src, a.poster])
        .filter((v): v is string => !!v?.startsWith("draft:"))
        .map((v) => v.slice(6)),
    ),
  ];
}
async function sign(paths: string[]) {
  if (!paths.length) return;
  const { error, data } = await cloud.storage.from(privateBucket).createSignedUrls(paths, 7200);
  if (error) throw error;
  for (const entry of data) {
    if (!entry.path || !entry.signedUrl || entry.error)
      throw Error("Could not load a private upload. Reopen the editor to retry.");
    mediaAliases.set("draft:" + entry.path, entry.signedUrl);
  }
}
async function upload(blob: Blob) {
  const ext = formats[blob.type];
  if (!ext || !blob.size || blob.size > 52428800)
    throw Error("Select a supported image or video up to 50 MB.");
  await ensureStorage();
  const bytes = await crypto.subtle.digest("SHA-256", await blob.arrayBuffer());
  const key =
    Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, "0")).join("") + "." + ext;
  const { error } = await cloud.storage
    .from(privateBucket)
    .upload(key, blob, { contentType: blob.type, upsert: false, cacheControl: "3600" });
  if (error && !/already exists|duplicate/i.test(error.message)) throw error;
  await sign([key]);
  return { src: "draft:" + key };
}
async function prepare(draft: Catalog) {
  const publication = { ...draft, media: appliedMedia(draft) };
  const paths = keys(publication);
  if (paths.length) await ensureStorage();
  for (const path of paths) {
    if (!keyPattern.test(path)) throw Error("Unknown file type.");
    const { error } = await cloud.storage
      .from(privateBucket)
      .copy(path, path, { destinationBucket: publicBucket });
    if (error && !/already exists|duplicate/i.test(error.message)) throw error;
  }
  const rewrite = (value: string) =>
    value.startsWith("draft:") && paths.includes(value.slice(6))
      ? publishedRoot + value.slice(6)
      : value;
  for (const a of draft.media) {
    a.src = rewrite(a.src);
    if (a.poster) a.poster = rewrite(a.poster);
  }
  return catalogFrom(publication);
}
async function loadWorkspace() {
  const { data: row, error } = await cloud
    .from("heimer_edits")
    .select("draft,revision,history")
    .eq("id", 1)
    .maybeSingle();
  if (error) throw error;
  if (!row) throw Error("This account does not have editor access.");
  const live = await cloud.from("heimer_site").select("content").eq("id", 1).single();
  if (live.error) throw live.error;
  const applied = catalogFrom(live.data.content ?? site);
  const draft = catalogFrom(row.draft ?? applied, true);
  await sign(keys(draft));
  versions = row.history ?? [];
  state = {
    draft,
    applied,
    revision: row.revision,
    backups: versions.map((v) => v.name),
    conflict: false,
  };
  return state;
}
export async function cloudRequest(path: string, body?: object) {
  if (path === "agreements") {
    // Keep client details outside the catalog, its history and the publication RPC.
    const { data, error } = await cloud.functions.invoke("agreement-workspace", {
      body: body ? { action: "save", workspace: body } : { action: "read" },
    });
    if (error) {
      const response = error.context;
      if (response instanceof Response) {
        const problem = await response.json().catch(() => null);
        if (typeof problem?.error === "string") throw Error(problem.error);
        if (response.status === 401 || response.status === 403)
          throw Error("Please sign in again with the studio owner account.");
      }
      throw Error("Could not reach private agreements. Check your connection and retry.");
    }
    const value = data?.workspace;
    if (value === null && !body) return null;
    if (
      !Number.isSafeInteger(value?.revision) ||
      !Array.isArray(value?.drafts) ||
      !Array.isArray(value?.versions)
    )
      throw Error("Incomplete response from private agreements. Reload before continuing.");
    return value;
  }
  if (path === "workspace") return loadWorkspace();
  if (path === "upload" && body instanceof Blob) return upload(body);
  if (path === "revision") {
    const { error, data } = await cloud
      .from("heimer_edits")
      .select("revision")
      .eq("id", 1)
      .maybeSingle();
    if (error) throw error;
    if (!data) {
      await cloud.auth.signOut({ scope: "local" });
      throw Error("Sign in again.");
    }
    return data;
  }
  const input = body as { name?: string; revision: string; draft?: Catalog };
  if (!state || state.revision !== input.revision)
    throw Error("This draft changed on another device. Reload to see the latest version.");
  const chosen =
    path === "draft"
      ? input.draft
      : path === "restore"
        ? versions.find((v) => v.name === input.name)?.content
        : path === "reset"
          ? state.applied
          : path === "apply"
            ? state.draft
            : null;
  const draft = catalogFrom(structuredClone(chosen), true);
  const publication = path === "apply" ? await prepare(draft) : null;
  const { data, error } = await cloud.rpc("heimer_write", {
    expected: input.revision,
    next_draft: draft,
    publication,
  });
  if (error) throw error;
  state = { ...state, draft, revision: data, applied: publication ?? state.applied };
  if (publication) {
    const updates = await cloud
      .from("heimer_edits")
      .select("history")
      .eq("id", 1)
      .eq("revision", data)
      .maybeSingle();
    if (updates.data) {
      versions = updates.data.history;
      state.backups = versions.map((v) => v.name);
    }
  }
  return state;
}

export async function renewMedia() {
  if (state) await sign(keys(state.draft));
}
export function clearEditor() {
  state = undefined;
  versions = [];
  mediaAliases.clear();
  ready = false;
}

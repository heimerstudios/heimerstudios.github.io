import { makeOffer } from "./offer.mjs";

const origin = "https://heimerstudios.github.io";
const headers = {
  "Access-Control-Allow-Origin": origin,
  "Access-Control-Allow-Methods": "OPTIONS, POST",
  "Access-Control-Allow-Headers": "content-type, apikey",
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
};
const answer = (payload, status = 200) => Response.json(payload, { status, headers });
const fail = (error, status = 400) => answer({ ok: false, error }, status);
const unavailable = () =>
  fail(
    "This client link is invalid or has been revoked. Ask Heimer Studios for a fresh link.",
    404,
  );

// The link is a read capability for a single offer, never an admin session.
// Resolve it again when signing. The public request cannot select a storage path.
export function clientHandler({ read, submit }) {
  return async (req) => {
    if (req.headers.get("origin") && req.headers.get("origin") !== origin) return unavailable();
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
    if (req.method !== "POST") return unavailable();
    if (Number(req.headers.get("content-length")) > 32000) return unavailable();
    try {
      const body = await req.text();
      if (body.length > 24000) return unavailable();
      const input = JSON.parse(body);
      if (
        typeof input?.token !== "string" ||
        !/^[a-f0-9]{32}$/.test(input.token) ||
        !["read", "submit"].includes(input.action)
      )
        return unavailable();
      const current = await read();
      const draft = current?.drafts.find((d) => !d.archived && d.invite === input.token);
      if (!draft) return unavailable();
      const { offer } = makeOffer(draft);
      if (!offer) return unavailable();
      if (input.action === "read") return answer({ ok: true, data: offer });
      const order = input.order;
      if (
        !order ||
        order.termsAccepted !== true ||
        order.authorityConfirmed !== true ||
        order.website ||
        !/^[a-f0-9-]{36}$/i.test(order.challenge) ||
        !/^\d{6}$/.test(order.code)
      )
        return fail("Verify your email and confirm the order.");
      const fixed = {
        engagement: offer.type,
        fee: offer.fee,
        quoteRef: offer.reference,
        services: [offer.service],
        specialRequests: offer.special,
        revisionRounds: offer.rounds,
        termsVersion: offer.version,
        ...(offer.type === "long"
          ? { monthlyScope: offer.scope, minTermMonths: 3 }
          : { deliverables: offer.scope, projectName: offer.project }),
      };
      if (Object.entries(fixed).some(([k, v]) => JSON.stringify(order[k]) !== JSON.stringify(v)))
        return fail("Your order does not match the studio quote. Reopen the original link.", 409);
      const result = await submit({ ...order, ...fixed, action: "client_submit" });
      if (result?.ok === false && typeof result.error === "string") return fail(result.error);
      if (!result?.ok || typeof result.data?.ref !== "string") throw Error("Missing confirmation");
      return answer({
        ok: true,
        data: { ref: result.data.ref, copySent: result.data.copySent === true },
      });
    } catch {
      return fail(
        "Could not confirm the request. Check your inbox before retrying or contact the studio.",
        503,
      );
    }
  };
}

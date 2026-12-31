import type { ClientSubmission } from "./client-api";
import { CLIENT_TERMS_VERSION } from "./client-config";
import { host, publishable } from "../content/hosting";

export type ClientOffer = {
  version: string;
  type: "long" | "short";
  scope: string;
  fee: number;
  reference: string;
  project: string;
  rounds: number;
  service: string;
  special: string;
};

type Reply<T> = { ok: true; data: T } | { ok: false; error: string };
async function call<T>(token: string, order?: ClientSubmission): Promise<Reply<T>> {
  const failure = {
    ok: false as const,
    error: order
      ? "Could not confirm submission. Check your inbox before retrying."
      : "Unable to open this agreement. Check the original link or contact the studio.",
  };
  if (!/^[0-9a-f]{32}$/.test(token)) return failure;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), order ? 50000 : 15000);
  try {
    const res = await fetch(host + "/functions/v1/client-order", {
      method: "POST",
      credentials: "omit",
      cache: "no-store",
      referrerPolicy: "no-referrer",
      headers: { "Content-Type": "application/json", apikey: publishable },
      signal: controller.signal,
      body: JSON.stringify({
        token,
        action: order ? "submit" : "read",
        order: order
          ? { ...order, termsVersion: CLIENT_TERMS_VERSION, userAgent: navigator.userAgent }
          : undefined,
      }),
    });
    const body = await res.json();
    if (body?.ok === false && typeof body.error === "string") return body;
    if (!res.ok || body?.ok !== true || !body.data) return failure;
    return body;
  } catch {
    return failure;
  } finally {
    clearTimeout(timer);
  }
}

export async function readOffer(token: string) {
  const res = await call<ClientOffer>(token);
  if (!res.ok) return res;
  if (
    res.data.version !== CLIENT_TERMS_VERSION ||
    !["short", "long"].includes(res.data.type) ||
    !Number.isInteger(res.data.fee) ||
    !res.data.scope ||
    !res.data.reference
  )
    return { ok: false as const, error: "Please request a new link for the current terms." };
  return res;
}
export const submitOffer = (token: string, order: ClientSubmission) =>
  call<{ ref: string; copySent: boolean }>(token, order);

import { CLIENT_API_URL, CLIENT_TERMS_VERSION } from "./client-config"
import type { EngagementType } from "./client-schedule"

/** Everything the client fills in. Fields that belong to the other engagement type are sent empty. */
export type ClientSubmission = {
  engagement: EngagementType
  clientKind: "Business" | "Individual"
  legalName: string
  address: string
  gst: string
  contactName: string
  contactEmail: string
  contactPhone: string
  signatoryName: string
  signatoryDesignation: string
  services: string[]
  fee: number
  quoteRef: string
  startDate: string
  brief: string
  nativeFiles: "Yes" | "No"
  generativeAi: "Allowed" | "Not allowed"
  portfolioUse: "Allowed" | "Not allowed"
  specialRequests: string
  revisionRounds: number
  extraRate: string
  // short-term only
  projectName: string
  deliverables: string
  deliveryDate: string
  // long-term only
  turnaround: string
  responseTime: string
  brandName: string
  monthlyScope: string
  minTermMonths: number
  website?: string // honeypot, must stay empty
}

type Reply<T> = { ok: true; data: T } | { ok: false; error: string; code?: string }

export const clientApiConfigured = () => CLIENT_API_URL.startsWith("https://")

export const submitClientAgreement = async (v: ClientSubmission): Promise<Reply<{ ref: string }>> => {
  if (!clientApiConfigured())
    return { ok: false, error: "Online signing isn't open yet. Please email us at contact.heimer.studios@gmail.com.", code: "not_configured" }
  try {
    // text/plain keeps this a "simple" request, so the browser skips the CORS preflight that Apps Script can't answer.
    const res = await fetch(CLIENT_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({
        action: "client_submit",
        ...v,
        termsVersion: CLIENT_TERMS_VERSION,
        userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
      }),
      redirect: "follow",
    })
    return (await res.json()) as Reply<{ ref: string }>
  } catch {
    return { ok: false, error: "Couldn't reach the server. Check your connection and try again.", code: "network" }
  }
}

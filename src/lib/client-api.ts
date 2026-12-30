import { CLIENT_API_URL, CLIENT_TERMS_VERSION } from "./client-config"
import type { EngagementType } from "./client-schedule"

/** Everything the client fills in. Fields that belong to the other engagement type are sent empty. */
export type ClientSubmission = {
  challenge: string
  code: string
  termsAccepted: boolean
  authorityConfirmed: boolean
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

export const clientApiConfigured = () => /^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(CLIENT_API_URL)

async function post<T>(payload: object): Promise<Reply<T>> {
  if (!clientApiConfigured())
    return { ok: false, error: "Online signing isn't open yet. Please email us at contact.heimer.studios@gmail.com.", code: "not_configured" }
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 45000)
  try {
    const res = await fetch(CLIENT_API_URL, {
      method: "POST", credentials: "omit", referrerPolicy: "no-referrer", cache: "no-store",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify({ ...payload, termsVersion: CLIENT_TERMS_VERSION }),
      redirect: "follow", signal: controller.signal,
    })
    if (!res.ok) throw new Error()
    const answer = await res.json() as Reply<T>
    if (!answer || typeof answer.ok !== "boolean") throw new Error()
    return answer
  } catch {
    return { ok: false, error: "We couldn't confirm delivery. Check your inbox. If needed, retry with the same code and unchanged details or email the studio.", code: "network" }
  } finally { clearTimeout(timer) }
}

export const requestClientCode = (contactEmail: string, website = "") =>
  post<{challenge: string}>({ action: "client_code", contactEmail, website })

export const submitClientAgreement = (v: ClientSubmission) =>
  post<{ref: string; copySent: boolean}>({
    ...v, action: "client_submit",
    userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
  })

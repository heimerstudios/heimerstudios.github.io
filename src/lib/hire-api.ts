import { HIRE_API_URL, TERMS_VERSION } from "./hire-config"

export type ApplyInput = {
  fullName: string
  email: string
  age: number
  role: string
  portfolio: string
  social: string
  website?: string // honeypot, must stay empty
}

export type ProfileInput = {
  phone: string
  cityState: string
  skills: string
  yearsExperience: number
  publicUsername: string
  availability: string
  existingClients: string
  shortFilm: "Yes" | "No"
}

export type OnboardingSession = {
  fullName: string
  stage: "terms" | "profile"
}

export type HubLinks = { slack: string; notion: string; discord: string }

type Reply<T> = { ok: true; data: T } | { ok: false; error: string; code?: string }

export const hireConfigured = () => HIRE_API_URL.startsWith("https://")

async function call<T>(payload: Record<string, unknown>): Promise<Reply<T>> {
  if (!hireConfigured()) return { ok: false, error: "Applications are not open yet. Please email us at contact.heimer.studios@gmail.com.", code: "not_configured" }
  try {
    // text/plain keeps this a "simple" request, so the browser skips the CORS preflight that Apps Script can't answer.
    const res = await fetch(HIRE_API_URL, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: JSON.stringify(payload),
      redirect: "follow",
    })
    const json = (await res.json()) as Reply<T>
    return json
  } catch {
    return { ok: false, error: "Couldn't reach the server. Check your connection and try again.", code: "network" }
  }
}

export const applyForWork = (v: ApplyInput) => call<{ received: true }>({ action: "apply", ...v })

export const getSession = (token: string) => call<OnboardingSession>({ action: "session", token })

export const acceptTerms = (token: string, signatureName: string) =>
  call<{ accepted: true }>({
    action: "accept_terms",
    token,
    signatureName,
    termsVersion: TERMS_VERSION,
    userAgent: typeof navigator === "undefined" ? "" : navigator.userAgent,
  })

export const completeProfile = (token: string, v: ProfileInput) => call<{ links: HubLinks; mailed?: boolean }>({ action: "complete", token, ...v })

/** the onboarding token travels in the URL as ?onboard_token=... */
export const readTokenFromUrl = (): string => {
  if (typeof window === "undefined") return ""
  const t = new URLSearchParams(window.location.search).get("onboard_token") ?? ""
  return /^[A-Za-z0-9_-]{20,128}$/.test(t) ? t : ""
}

export const clearTokenFromUrl = () => {
  if (typeof window === "undefined") return
  const u = new URL(window.location.href)
  u.searchParams.delete("onboard_token")
  window.history.replaceState({}, "", u.pathname + (u.search ? u.search : "") + u.hash)
}

export type EnquiryInput = {
  name: string
  phone: string
  email: string
  message: string
  items: { category: string; tier: string; price: string }[]
  website?: string // honeypot
}

/** pricing-page enquiry: lands in contact.heimer.studios@gmail.com with the client's address as reply-to */
export const sendEnquiry = (v: EnquiryInput) => call<{ sent: true }>({ action: "enquiry", ...v })

import { site } from "../content/catalog"

/** Studio phone number shown on the pricing page contact card, e.g. "+91 98765 43210". Leave "" to hide the phone card. */
export const STUDIO_PHONE: string = "080178 45508"

export type Tier = {
  name: string
  /** small label above the price, e.g. "Starting at". Empty for custom quotes. */
  from: string
  amount: string
  /** e.g. "/min", "/design", "per project" */
  unit?: string
  /** extra tag next to the price, e.g. "Custom Quote" */
  tag?: string
  features: string[]
}

export type Category = { id: string; no: string; title: string; chip: string; sub: string; tiers: Tier[] }

export type NoteGroup = { title: string; points: string[] }

export const CATEGORIES = site.pricing
export const NOTE_GROUPS = site.notes

/** one-line price text, used in the enquiry window and the email */
export const priceLabel = (t: Tier) => {
  const unit = !t.unit || t.unit.startsWith("/") ? t.unit : " " + t.unit
  return [t.from, t.amount + (unit ?? ""), t.tag ? "(" + t.tag + ")" : ""].filter(Boolean).join(" ")
}

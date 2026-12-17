/*
 * Payment schedule for the Client Service Agreement. Keep in sync with Clause 5.1 and Clause 6.2 of the agreement
 * (components/client-terms.ts) and with scheduleFor_() in backend/ClientAgreement.gs.
 * All amounts are in rupees and exclude GST.
 */
export type EngagementType = "short" | "long"

/** Clause 5.2: the advance is payable within 3 Working Days of the Studio accepting the Order. */
export const ADVANCE_WINDOW_DAYS = 3

export type Instalment = { label: string; percent: number; amount: number; when: string }

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN")

/** Splits `fee` by percentages; the last instalment takes the rounding remainder so the parts always add up to the fee. */
function split(fee: number, parts: { label: string; percent: number; when: string }[]): Instalment[] {
  let used = 0
  return parts.map((p, i) => {
    const last = i === parts.length - 1
    const amount = last ? fee - used : Math.round((fee * p.percent) / 100)
    used += amount
    return { label: p.label, percent: p.percent, amount, when: p.when }
  })
}

export function scheduleFor(type: EngagementType, fee: number): Instalment[] {
  if (!Number.isFinite(fee) || fee <= 0) return []
  const whole = Math.round(fee)
  if (type === "long")
    return [{ label: "First month's fee", percent: 100, amount: whole, when: "In advance, within the Advance Window. Later months: invoiced on the 1st, due by the 5th." }]
  if (whole < 10000)
    return split(whole, [
      { label: "Advance", percent: 50, when: "Before work starts" },
      { label: "Final payment", percent: 50, when: "Before final files are released" },
    ])
  if (whole < 50000)
    return split(whole, [
      { label: "Advance", percent: 40, when: "Before work starts" },
      { label: "Final payment", percent: 60, when: "Before final files are released" },
    ])
  return split(whole, [
    { label: "Advance", percent: 30, when: "Before work starts" },
    { label: "First draft", percent: 40, when: "When the first draft is shared" },
    { label: "Final payment", percent: 30, when: "Before final files are released" },
  ])
}

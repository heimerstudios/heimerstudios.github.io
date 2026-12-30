import { readFileSync } from "node:fs"
import { runInNewContext } from "node:vm"
import { describe, expect, it } from "vitest"
import { site } from "../content/catalog"
import { catalogFrom } from "../content/hosting"
import { CLIENT_TERMS_VERSION } from "../lib/client-config"
import { TERMS_VERSION } from "../lib/hire-config"
import { scheduleFor } from "../lib/client-schedule"
import { AGREEMENT, PAYMENT } from "../components/legal-terms"
import { COMMON_TERMS, SHORT_TERMS, LONG_TERMS } from "../components/client-terms"

// Use only the pure Apps Script helpers. No spreadsheet, auth, email or live service.
const gs = readFileSync("backend/ClientAgreement.gs", "utf8")
const api = runInNewContext(gs + "\n;({ clean_, scheduleFor_, addWorkingDays_, CLIENT_TERMS_VERSION_ })", {
  PropertiesService: { getScriptProperties: () => ({ getProperty: () => "2026-12-25, 2027-01-01" }) },
  Utilities: { formatDate: (date: Date, zone: string) => zone === "UTC" ? date.toISOString().slice(0, 10) : "2026-12-01" },
})

describe("contracts and pricing", () => {
  it("shows the same versions in the readers and acceptance records", () => {
    for (const doc of [AGREEMENT, PAYMENT]) expect(doc.subtitle).toContain("Version " + TERMS_VERSION)
    for (const doc of [COMMON_TERMS, SHORT_TERMS, LONG_TERMS]) expect(doc.subtitle).toContain("Version " + CLIENT_TERMS_VERSION)
    expect(api.CLIENT_TERMS_VERSION_).toBe(CLIENT_TERMS_VERSION)
  })

  it("updates only known older catalogue text and preserves a custom rate and note", () => {
    const draft = structuredClone(site)
    draft.notes[0]!.points[0] = "50% advance to begin work, balance on delivery."
    draft.notes[0]!.points[1] = "Individually quoted."
    draft.pricing[0]!.tiers[0]!.amount = "₹625"
    const view = catalogFrom(draft)
    expect(view.pricing).toEqual(draft.pricing)
    expect(view.notes[0]!.points[0]).toMatch(/₹50,000/)
    expect(view.notes[0]!.points[1]).toBe("Individually quoted.")
    expect(catalogFrom(view)).toEqual(view)
    expect(draft.notes[0]!.points[0]).toMatch(/^50%/)
  })

  it.each([400, 499, 9999, 10000, 20000, 49999, 50000, 50001, 10000000])("matches both schedules at ₹%i", fee => {
    for (const plan of ["short", "long"] as const) {
      const parts = scheduleFor(plan, fee)
      expect(api.scheduleFor_(plan, fee)).toEqual(parts)
      expect(parts.reduce((sum, p) => sum + p.amount, 0)).toBe(fee)
    }
  })

  it("keeps web, monthly scope, revision and response fields on a future online order", () => {
    const order = {
      engagement: "long", termsVersion: CLIENT_TERMS_VERSION, clientKind: "Individual", legalName: "Example Person",
      address: "Example Street, India", contactEmail: "client@example.com", contactName: "Client",
      contactPhone: "9000000000", signatoryName: "Example Person", services: ["Web Development"],
      fee: 20000, startDate: "2026-12-21", revisionRounds: 3, brandName: "Example",
      monthlyScope: "Website maintenance", minTermMonths: 3, extraRate: "₹200", turnaround: "3 days", responseTime: "4 hours",
    }
    const clean = api.clean_(order)
    expect(clean.revisionRounds).toBe(3)
    expect(clean.services).toEqual(["Web Development"])
    for (const value of ["₹200", "3 days", "4 hours"]) expect(clean.specialRequests).toContain(value)
    expect(api.clean_({ ...order, termsVersion: "1.0" }).error).toBeTruthy()
    expect(api.clean_({ ...order, revisionRounds: 0 }).error).toBeTruthy()
    expect(api.clean_({ ...order, fee: 400.5 }).error).toBeTruthy()
  })

  it("skips listed holidays and Sundays but counts Saturdays", () => {
    expect(api.addWorkingDays_("2026-12-24", 3)).toBe("2026-12-29")
  })
})

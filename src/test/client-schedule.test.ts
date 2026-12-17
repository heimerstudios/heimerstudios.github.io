import { describe, expect, it } from "vitest"
import { scheduleFor } from "@/lib/client-schedule"

const pcts = (fee: number) => scheduleFor("short", fee).map((s) => s.percent)

describe("client payment schedule (Clause 5.1)", () => {
  it("uses 50 / 50 below ₹10,000", () => {
    expect(pcts(9999)).toEqual([50, 50])
    expect(pcts(3000)).toEqual([50, 50])
  })
  it("uses 40 / 60 from ₹10,000 to ₹49,999", () => {
    expect(pcts(10000)).toEqual([40, 60])
    expect(pcts(49999)).toEqual([40, 60])
  })
  it("uses 30 / 40 / 30 from ₹50,000", () => {
    expect(pcts(50000)).toEqual([30, 40, 30])
    expect(pcts(250000)).toEqual([30, 40, 30])
  })
  it("always keeps the advance between 25% and 50% of the fee", () => {
    for (const fee of [1000, 4999, 9999, 10000, 24999, 49999, 50000, 120000]) {
      const first = scheduleFor("short", fee)[0]!
      expect(first.percent).toBeGreaterThanOrEqual(25)
      expect(first.percent).toBeLessThanOrEqual(50)
    }
  })
  it("adds up to the fee exactly, even with odd rupee amounts", () => {
    for (const fee of [1001, 10001, 12345, 49999, 50001, 99999]) {
      const total = scheduleFor("short", fee).reduce((a, s) => a + s.amount, 0)
      expect(total).toBe(fee)
    }
  })
  it("takes the whole first month up front for a retainer", () => {
    const s = scheduleFor("long", 15000)
    expect(s).toHaveLength(1)
    expect(s[0]!.amount).toBe(15000)
  })
  it("returns nothing for a missing or invalid fee", () => {
    expect(scheduleFor("short", 0)).toEqual([])
    expect(scheduleFor("short", Number.NaN)).toEqual([])
    expect(scheduleFor("long", -5)).toEqual([])
  })
})

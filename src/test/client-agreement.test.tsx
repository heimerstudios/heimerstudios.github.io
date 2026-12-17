import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// No @testing-library/dom in this repo, so these tests drive the page with plain DOM calls inside React's act().
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no IntersectionObserver, which the heading effect (ScrambleText) uses
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } })

const submit = vi.fn()
vi.mock("@/lib/client-api", () => ({ submitClientAgreement: (...a: unknown[]) => submit(...a) }))

import ClientAgreement from "@/components/ClientAgreement"

let host: HTMLDivElement
let root: Root

const mount = () => {
  act(() => root.render(<ClientAgreement onClose={() => {}} />))
}
const all = <T extends Element>(sel: string) => Array.from(host.querySelectorAll<T>(sel))
const radio = (re: RegExp) => all<HTMLElement>('[role="radio"]').find((e) => re.test(e.textContent ?? ""))!
const button = (re: RegExp) => all<HTMLButtonElement>("button").find((e) => re.test(e.textContent ?? ""))!
const field = (re: RegExp) => {
  const label = all<HTMLLabelElement>("label").find((l) => re.test(l.textContent ?? ""))
  if (!label) throw new Error("no label " + re)
  return (label.htmlFor ? host.querySelector<HTMLElement>("#" + label.htmlFor) : label.querySelector<HTMLElement>("input"))! as HTMLInputElement
}
const click = (el: HTMLElement) => act(() => el.click())
const type = (re: RegExp, value: string) => {
  const el = field(re)
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  act(() => {
    Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value)
    el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }))
  })
}
const future = (days: number) => new Date(Date.now() + days * 864e5).toISOString().slice(0, 10)
const flush = () => act(async () => { await Promise.resolve() })

function fillShortProject() {
  type(/legal business name/i, "Acme Pvt Ltd")
  type(/^address/i, "12 MG Road, Bengaluru, Karnataka 560001")
  type(/contact person/i, "Riya Sharma")
  type(/contact email/i, "riya@acme.in")
  type(/phone/i, "+91 98765 43210")
  type(/project name/i, "Launch teaser")
  type(/what you want delivered/i, "1 teaser video, 30 seconds, 1080p MP4")
  click(button(/^Video Editing$/))
  type(/project fee from our quote/i, "12000")
  type(/preferred start date/i, future(3))
  type(/final delivery needed by/i, future(20))
  type(/e-signature/i, "Riya Sharma")
  type(/designation/i, "Marketing Head")
}
const tickBoth = () => {
  click(field(/read and accept the client service agreement/i))
  click(field(/authorised to sign/i))
}

beforeEach(() => {
  submit.mockReset()
  window.history.replaceState(null, "", "/")
  host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
})

describe("Client Service Agreement page", () => {
  it("asks for the engagement type first and shows the form only after choosing", () => {
    mount()
    expect(host.querySelector("h1")?.getAttribute("aria-label")).toBe("Client Service Agreement")
    expect(all("label").some((l) => /legal business name/i.test(l.textContent ?? ""))).toBe(false)
    click(radio(/short-term project/i))
    expect(field(/legal business name/i)).toBeTruthy()
    expect(field(/project name/i)).toBeTruthy()
    expect(all("label").some((l) => /what you need each month/i.test(l.textContent ?? ""))).toBe(false)
  })

  it("shows the retainer fields for a long-term engagement", () => {
    mount()
    click(radio(/long-term retainer/i))
    expect(field(/what you need each month/i)).toBeTruthy()
    expect(all("label").some((l) => /project name/i.test(l.textContent ?? ""))).toBe(false)
  })

  it("shows the matching payment schedule for the fee", () => {
    mount()
    click(radio(/short-term project/i))
    type(/project fee from our quote/i, "12000")
    const cells = all("td").map((c) => c.textContent)
    expect(cells).toContain("₹4,800") // 40% advance
    expect(cells).toContain("₹7,200") // 60% final
  })

  it("keeps the send button off until both boxes are ticked and a name is typed", () => {
    mount()
    click(radio(/short-term project/i))
    expect(button(/sign & send/i).disabled).toBe(true)
    type(/e-signature/i, "Riya Sharma")
    tickBoth()
    expect(button(/sign & send/i).disabled).toBe(false)
  })

  it("does not send an incomplete form and points at the problems", () => {
    mount()
    click(radio(/short-term project/i))
    type(/e-signature/i, "Riya Sharma")
    tickBoth()
    click(button(/sign & send/i))
    expect(submit).not.toHaveBeenCalled()
    expect(host.textContent).toMatch(/some details need your attention/i)
  })

  it("sends a complete short-term order and shows the reference", async () => {
    submit.mockResolvedValue({ ok: true, data: { ref: "CSA-2612-0001" } })
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    click(button(/sign & send/i))
    await flush()
    expect(host.textContent).toContain("CSA-2612-0001")
    const sent = submit.mock.calls[0]![0] as Record<string, unknown>
    expect(sent).toMatchObject({ engagement: "short", fee: 12000, legalName: "Acme Pvt Ltd", projectName: "Launch teaser", services: ["Video Editing"], signatoryName: "Riya Sharma", brandName: "", minTermMonths: 0 })
  })

  it("shows the server's message when sending fails", async () => {
    submit.mockResolvedValue({ ok: false, error: "Online signing isn't open yet." })
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    click(button(/sign & send/i))
    await flush()
    expect(host.textContent).toMatch(/isn't open yet/i)
  })

  it("pre-selects the type from ?plan=long", () => {
    window.history.replaceState(null, "", "/?plan=long")
    mount()
    expect(radio(/long-term retainer/i).getAttribute("aria-checked")).toBe("true")
  })
})

import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

// No @testing-library/dom in this repo, so these tests drive the page with plain DOM calls inside React's act().
;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

// jsdom has no IntersectionObserver, which the heading effect (ScrambleText) uses
vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} takeRecords() { return [] } })

const submit = vi.fn()
const requestCode = vi.fn()
let signing = true
vi.mock("@/lib/client-api", () => ({ clientApiConfigured: () => signing, requestClientCode: (...args: unknown[]) => requestCode(...args), submitClientAgreement: (...a: unknown[]) => submit(...a) }))

import ClientAgreement from "@/components/ClientAgreement"
import { COMMON_TERMS, SHORT_TERMS, LONG_TERMS } from "@/components/client-terms"
import { site } from "@/content/catalog"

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
  signing = true
  submit.mockReset()
  requestCode.mockReset().mockResolvedValue({ok:true,data:{challenge:"session-1"}})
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
  it.each(["desktop", "touch", "reduced"])("uses the shared opening scramble on %s", (mode) => {
    vi.useFakeTimers()
    const match = window.matchMedia
    const media = vi.spyOn(window, "matchMedia").mockImplementation((query) => ({
      ...match(query),
      matches: (mode === "touch" && query.includes("pointer: coarse")) ||
        (mode === "reduced" && query.includes("prefers-reduced-motion: reduce")),
    }))
    try {
      mount()
      const title = host.querySelector("h1")!
      const active = () => title.querySelectorAll('[data-active="reveal"]').length
      const letters = (selector: string) => Array.from(title.querySelectorAll(selector), el => el.textContent).join("")
      expect(title.getAttribute("aria-label")).toBe("Client Service Agreement")
      expect(letters(".scramble-original")).toBe("CLIENTSERVICEAGREEMENT")
      expect(active()).toBe(mode === "reduced" ? 0 : 22)
      act(() => vi.advanceTimersByTime(650))
      if (mode !== "reduced") {
        expect(active()).toBeGreaterThan(0)
        expect(active()).toBeLessThan(22)
      }
      act(() => vi.advanceTimersByTime(900))
      expect(active()).toBe(0)
      expect(letters(".scramble-glyph")).toBe("CLIENTSERVICEAGREEMENT")
      click(radio(/short-term project/i))
      expect(active()).toBe(0)
    } finally {
      media.mockRestore()
      vi.useRealTimers()
    }
  })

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
    expect(button(/send verification code/i).disabled).toBe(true)
    type(/e-signature/i, "Riya Sharma")
    tickBoth()
    expect(button(/send verification code/i).disabled).toBe(false)
  })

  it("does not send an incomplete form and points at the problems", () => {
    mount()
    click(radio(/short-term project/i))
    type(/e-signature/i, "Riya Sharma")
    tickBoth()
    click(button(/send verification code/i))
    expect(submit).not.toHaveBeenCalled()
    expect(host.textContent).toMatch(/some details need your attention/i)
  })

  it("sends a complete short-term order and shows the reference", async () => {
    submit.mockResolvedValue({ ok: true, data: { ref: "CSA-2612-0001", copySent: true } })
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    click(button(/send verification code/i))
    await flush()
    expect(requestCode).toHaveBeenCalledWith("riya@acme.in", "")
    expect(submit).not.toHaveBeenCalled()
    type(/email verification code/i, "012345")
    click(button(/sign & send/i))
    await flush()
    expect(host.textContent).toContain("CSA-2612-0001")
    const sent = submit.mock.calls[0]![0] as Record<string, unknown>
    expect(sent).toMatchObject({ challenge: "session-1", code: "012345", termsAccepted: true, authorityConfirmed: true, engagement: "short", fee: 12000, legalName: "Acme Pvt Ltd", projectName: "Launch teaser", services: ["Video Editing"], signatoryName: "Riya Sharma", brandName: "", minTermMonths: 0 })
  })

  it("shows the server's message when sending fails", async () => {
    submit.mockResolvedValue({ ok: false, error: "Online signing isn't open yet." })
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    click(button(/send verification code/i))
    await flush()
    expect(requestCode).toHaveBeenCalledWith("riya@acme.in", "")
    expect(submit).not.toHaveBeenCalled()
    type(/email verification code/i, "012345")
    click(button(/sign & send/i))
    await flush()
    expect(host.textContent).toMatch(/isn't open yet/i)
  })

  it("pre-selects the type from ?plan=long", () => {
    window.history.replaceState(null, "", "/?plan=long")
    mount()
    expect(radio(/long-term retainer/i).getAttribute("aria-checked")).toBe("true")
  })

  it("shows contact and a payment preview without collecting personal data while signing is off", () => {
    signing = false
    mount()
    expect(host.querySelector(".hs-ca-hero a")?.getAttribute("href")).toBe("mailto:contact.heimer.studios@gmail.com")
    expect(host.textContent).toContain("Online signing is currently unavailable")
    for (const plan of [/short-term project/i, /long-term retainer/i]) {
      click(radio(plan))
      expect(host.querySelector('#ca-email, #ca-sig, [type="submit"], [type="checkbox"]')).toBeNull()
      type(/fee from our quote/i, "₹12,000")
      expect(all("td").map((cell) => cell.textContent)).toContain(plan.source.startsWith("short") ? "₹4,800" : "₹12,000")
      act(() => { host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })) })
      expect(submit).not.toHaveBeenCalled()
    }
  })

  it("displays edited package prices and accepts the ₹400 short-form rate", () => {
    signing = false
    const draft = structuredClone(site)
    draft.pricing[0]!.tiers[1]!.amount = "₹1,135"
    act(() => root.render(<ClientAgreement catalog={draft} onClose={() => {}} />))
    expect(host.querySelectorAll(".hs-ca-rates dd")).toHaveLength(15)
    expect(host.querySelector(".hs-ca-rates")?.textContent).toContain("₹1,135/min")
    expect(host.querySelector(".hs-ca-rates")?.textContent).toContain("₹2,000–5,000/month")
    click(radio(/short-term project/i))
    type(/project fee/i, "400")
    expect(all(".hs-ca-sched td").map(el => el.textContent).filter(t => t === "₹200")).toHaveLength(2)
    expect(host.querySelector('[type="submit"]')).toBeNull()
  })

  it("retains quoted retainer rounds, service levels and web development", async () => {
    submit.mockResolvedValue({ ok: true, data: { ref: "CSA-TEST" } })
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    click(radio(/long-term retainer/i))
    click(button(/^Web Development$/i))
    type(/brand or business name/i, "Acme")
    type(/what you need each month/i, "Website maintenance and marketing")
    type(/revision rounds/i, "3")
    type(/extra round or overage/i, "₹900 per page")
    type(/turnaround by deliverable/i, "2 days")
    type(/^response time/i, "4 hours")
    type(/monthly fee/i, "20000")
    type(/e-signature/i, "Riya Sharma")
    type(/designation/i, "Director")
    tickBoth()
    click(button(/send verification code/i))
    await flush()
    expect(requestCode).toHaveBeenCalledWith("riya@acme.in", "")
    expect(submit).not.toHaveBeenCalled()
    type(/email verification code/i, "012345")
    click(button(/sign & send/i))
    await flush()
    expect(submit).toHaveBeenCalledWith(expect.objectContaining({
      revisionRounds: 3, extraRate: "₹900 per page", turnaround: "2 days", responseTime: "4 hours",
      services: expect.arrayContaining(["Web Development"]), fee: 20000, engagement: "long",
    }))
  })

  it("keeps quoted fees separate and clears signatures when the plan changes", () => {
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    click(radio(/long-term retainer/i))
    expect(field(/monthly fee/i).value).toBe("")
    expect(field(/e-signature/i).value).toBe("")
    expect(all<HTMLInputElement>('input[type="checkbox"]').every((el) => !el.checked)).toBe(true)
    type(/monthly fee/i, "24000")
    click(radio(/short-term project/i))
    expect(field(/project fee/i).value).toBe("12000")
    expect(button(/send verification code/i).disabled).toBe(true)
    expect(field(/project name/i).value).toBe("Launch teaser")
  })

  it("does not carry business authorisation across to an individual", () => {
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    type(/^You are/i, "Individual")
    expect(field(/18 or older/i).checked).toBe(false)
    expect(field(/e-signature/i).value).toBe("")
    expect(host.querySelector("#ca-desig")).toBeNull()
    act(() => { host.querySelector("form")!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })) })
    expect(submit).not.toHaveBeenCalled()
  })

  it("never inflates decimal quotes or previews out-of-range fees", () => {
    mount()
    click(radio(/short-term project/i))
    for (const invalid of ["399", "12,000.50", "-10000", "1200,000", "10000001", "1234567890"]) {
      type(/project fee/i, invalid)
      expect(field(/project fee/i).value).toBe(invalid)
      expect(host.querySelector(".hs-ca-sched")).toBeNull()
    }
    type(/project fee/i, "₹1,00,000.00")
    expect(host.querySelector(".hs-ca-sched")?.textContent).toContain("₹30,000")
  })

  it("labels all sections and opens the matching document for a preselected plan", () => {
    window.history.replaceState(null, "", "/?plan=long#client-agreement")
    mount()
    for (const el of all("[aria-labelledby]")) expect(document.getElementById(el.getAttribute("aria-labelledby")!)).toBeTruthy()
    const selected = () => host.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]')!
    expect(selected().id).toBe("ca-tab-long")
    act(() => { selected().dispatchEvent(new KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" })) })
    expect(selected().id).toBe("ca-tab-key")
    expect(host.querySelector('[role="tabpanel"]')?.getAttribute("aria-labelledby")).toBe(selected().id)
  })
  it("exposes every client clause and keeps the quote while searching across documents", () => {
    signing = false
    mount()
    click(radio(/short-term project/i))
    type(/project fee/i, "15000")
    click(button(/Larger text/))
    for (const doc of [COMMON_TERMS, SHORT_TERMS, LONG_TERMS]) {
      click(host.querySelector<HTMLElement>("#ca-tab-" + doc.id)!)
      click(button(/Expand all/))
      const article = host.querySelector(".hs-paper")!
      expect(article.querySelectorAll(".hs-chapter-body[hidden]")).toHaveLength(0)
      for (const b of doc.blocks) {
        const values = b.t === "table" ? [...b.head, ...b.rows.flat()] : b.t === "ul" ? b.items : [b.text]
        for (const value of values) expect(article.textContent).toContain(value)
      }
      const search = host.querySelector<HTMLInputElement>('input[type=search]')!
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(search, "payment")
        search.dispatchEvent(new Event("input", { bubbles: true }))
      })
      expect(article.querySelector("mark")?.textContent).toMatch(/payment/i)
      expect(host.querySelector(".hs-reading-large")).toBeTruthy()
    }
    expect(field(/project fee/i).value).toBe("15000")
    expect(submit).not.toHaveBeenCalled()
  })
  it("invalidates verification on email change and preserves saved references when mail is delayed", async () => {
    submit.mockResolvedValue({ ok: true, data: { ref: "CSA-QUEUED", copySent: false } })
    mount()
    click(radio(/short-term project/i))
    fillShortProject()
    tickBoth()
    click(button(/send verification code/i))
    await flush()
    type(/email verification code/i, "001122")
    type(/contact email/i, "corrected@example.com")
    expect(host.querySelector("#ca-code")).toBeNull()
    click(button(/send verification code/i))
    await flush()
    expect(button(/sign & send/i).disabled).toBe(true)
    type(/email verification code/i, "001122")
    click(button(/sign & send/i))
    await flush()
    expect(host.textContent).toContain("CSA-QUEUED")
    expect(host.textContent).toContain("Do not resubmit")
  })
})

describe("client links",()=>{
  afterEach(()=>{vi.restoreAllMocks()})
  const token="b".repeat(32)
  const offer={type:"long",version:"1.1",reference:"HS-SAMPLE",project:"",service:"Video Editing",scope:"Monthly content and editing",fee:4200,rounds:2,special:"Apply the written fee schedule."}
  it("uses the fixed order, asks for client details and submits the addendum only after verification",async()=>{
    const fetcher=vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(Response.json({ok:true,data:offer})).mockResolvedValueOnce(Response.json({ok:true,data:{ref:"CSA-SAMPLE",copySent:true}}))
    await act(async()=>root.render(<ClientAgreement onClose={()=>{}} invitation={token}/>))
    expect(host.querySelector(".hs-ca-offer")?.textContent).toContain(offer.special)
    expect(host.querySelector<HTMLInputElement>("#ca-fee")!.readOnly).toBe(true)
    expect(host.querySelector<HTMLTextAreaElement>("#ca-scope")!.readOnly).toBe(true)
    expect(host.querySelector(".hs-ca-types")).toBeNull()
    type(/legal business name/i,"Mock client")
    type(/^address/i,"Example address in Bengaluru")
    type(/contact person/i,"Example Client")
    type(/contact email/i,"sample@example.org")
    type(/phone/i,"9876543210")
    type(/brand or business name/i,"Brand")
    type(/preferred start date/i,future(3))
    type(/e-signature/i,"Example Client")
    type(/designation/i,"Owner")
    tickBoth()
    click(button(/send verification code/i))
    await flush()
    expect(requestCode).toHaveBeenCalledWith("sample@example.org","")
    type(/email verification code/i,"123456")
    click(button(/sign & send/i))
    await flush()
    expect(submit).not.toHaveBeenCalled()
    const body=JSON.parse(String(fetcher.mock.calls[1]![1]!.body))
    expect(body).toMatchObject({token,action:"submit",order:{quoteRef:offer.reference,engagement:"long",monthlyScope:offer.scope,specialRequests:offer.special,minTermMonths:3,fee:4200,termsVersion:"1.1",termsAccepted:true}})
    expect(host.textContent).toContain("CSA-SAMPLE")
  })
  it("never opens the blank form for an invalid or revoked quote",async()=>{
    vi.spyOn(globalThis,"fetch").mockResolvedValueOnce(Response.json({ok:false,error:"Link revoked"},{status:404}))
    await act(async()=>root.render(<ClientAgreement onClose={()=>{}} invitation={token}/>))
    expect(host.textContent).toContain("Link revoked")
    expect(host.querySelector("form")).toBeNull()
  })
})

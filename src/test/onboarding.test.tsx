import { act } from "react"
import { createRoot, type Root } from "react-dom/client"
import { afterEach, beforeEach, expect, it, vi } from "vitest"
import HireModal from "../components/HireFlow"
import { AGREEMENT, PAYMENT } from "../components/legal-terms"

const api = vi.hoisted(() => ({
  getSession: vi.fn(), acceptTerms: vi.fn(), applyForWork: vi.fn(), completeProfile: vi.fn(), clearTokenFromUrl: vi.fn(),
}))
vi.mock("../lib/hire-api", () => api)

let host: HTMLDivElement
let root: Root
const find = <T extends HTMLElement = HTMLElement>(selector: string) => host.querySelector<T>(selector)!
const click = async (selector: string) => { await act(async () => find(selector).click()) }
const enter = (selector: string, value: string) => act(() => {
  const el = find<HTMLInputElement>(selector)
  const proto = el instanceof HTMLSelectElement ? HTMLSelectElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, "value")!.set!.call(el, value)
  el.dispatchEvent(new Event(el instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }))
})
const submit = () => click('button[type="submit"]')
async function mount(token = "fixture") {
  await act(async () => root.render(<HireModal token={token} onFinished={vi.fn()} onClose={vi.fn()} />))
}

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} })
  vi.resetAllMocks()
  api.getSession.mockResolvedValue({ ok: true, data: { fullName: "Example Editor", stage: "terms" } })
  host = document.createElement("div")
  document.body.appendChild(host)
  root = createRoot(host)
})
afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.unstubAllGlobals()
})

it("validates each application step, keeps drafts on Back and only submits once", async () => {
  await mount("")
  await submit()
  expect(find("#hh-name").getAttribute("aria-invalid")).toBe("true")
  enter("#hh-name", "Example Editor")
  enter("#hh-email", "example@example.org")
  enter("#hh-age", "17")
  await submit()
  expect(find("#hh-role")).toBeNull()
  enter("#hh-age", "20")
  await submit()
  enter("#hh-role", "Video Editor")
  enter("#hh-social", "@sample")
  enter("#hh-portfolio", "example.org/work")
  await click(".hs-flow-actions .hs-hire-ghost")
  expect(find<HTMLInputElement>("#hh-email").value).toBe("example@example.org")
  await submit()
  expect(find<HTMLInputElement>("#hh-portfolio").value).toBe("example.org/work")
  expect(api.applyForWork).not.toHaveBeenCalled()
  api.applyForWork.mockResolvedValue({ ok: true })
  await submit()
  expect(api.applyForWork).toHaveBeenCalledTimes(1)
  expect(api.applyForWork).toHaveBeenCalledWith(expect.objectContaining({ age: 20, portfolio: "https://example.org/work" }))
})

it("keeps every agreement and payment clause readable, with searchable tables and no implied consent", async () => {
  await mount()
  for (const doc of [AGREEMENT, PAYMENT]) {
    await click("#editor-tab-" + doc.id)
    await click(".hs-reading-tools button")
    const article = find(".hs-paper")
    expect(article.querySelectorAll(".hs-chapter-body[hidden]")).toHaveLength(0)
    for (const b of doc.blocks) {
      const strings = b.t === "table" ? [...b.head, ...b.rows.flat()] : b.t === "ul" ? b.items : [b.text]
      for (const value of strings) expect(article.textContent).toContain(value)
    }
  }
  enter('input[type="search"]', "₹13,500")
  expect(find(".hs-paper mark").textContent).toBe("₹13,500")
  enter('input[type="search"]', "[(missing)")
  expect(find(".hs-paper-caption").textContent).toMatch(/No matches/)
  await click(".hs-reading-tools button")
  expect(find<HTMLInputElement>('input[type="search"]').value).toBe("")
  await click(".hs-read-actions button")
  expect(find(".hs-reading-large")).toBeTruthy()
  expect(find<HTMLButtonElement>(".hs-hire-sign button").disabled).toBe(true)
  expect(api.acceptTerms).not.toHaveBeenCalled()
})

it("preserves consent while reviewing, then submits profile details on the final step only", async () => {
  api.acceptTerms.mockResolvedValue({ ok: true })
  api.completeProfile.mockResolvedValue({ok: true, data: {links: {}, mailed: true}})
  await mount()
  await click(".hs-flow-consent input")
  await click(".hs-flow-consent .hs-hire-link")
  expect(find("#editor-tab-agreement").getAttribute("aria-selected")).toBe("true")
  enter("#hh-sig", "Example Editor")
  expect(find<HTMLButtonElement>(".hs-hire-sign button").disabled).toBe(true)
  await click(".hs-flow-consent + .hs-flow-consent input")
  await click(".hs-hire-sign button")
  expect(api.acceptTerms).toHaveBeenCalledWith("fixture", "Example Editor")
  enter("#hp-phone", "9000000000")
  enter("#hp-city", "Delhi")
  enter("#hp-skills", "Blender")
  enter("#hp-years", "2.5")
  await submit()
  enter("#hp-user", "@sample")
  enter("#hp-avail", "20 hours IST")
  await click(".hs-hire-radio label:last-of-type input")
  await click(".hs-flow-actions .hs-hire-ghost")
  expect(find<HTMLInputElement>("#hp-skills").value).toBe("Blender")
  expect(api.completeProfile).not.toHaveBeenCalled()
  await submit()
  await submit()
  expect(api.completeProfile).toHaveBeenCalledWith("fixture", expect.objectContaining({
    yearsExperience: 2.5, shortFilm: "No", availability: "20 hours IST", publicUsername: "@sample",
  }))
  expect(find(".hs-hire-hub")).toBeTruthy()
  expect(api.clearTokenFromUrl).toHaveBeenCalledTimes(1)
})

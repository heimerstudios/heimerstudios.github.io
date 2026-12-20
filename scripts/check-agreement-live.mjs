import { chromium } from "playwright-core"
import assert from "node:assert/strict"

// Smoke-test the published agreement with an empty browser profile. No writes or third-party connections.
const origin = "https://heimerstudios.github.io"
const browser = await chromium.launch({ channel: "chrome" })
try {
  const page = await browser.newPage({ reducedMotion: "reduce" })
  await page.route("**/*", route => {
    const req = route.request()
    if (req.method() === "GET" && new URL(req.url()).origin === origin && req.resourceType() !== "media") return route.continue()
    return route.abort()
  })
  async function preview(label) {
    const jpeg = await page.screenshot({ type: "jpeg", quality: 56 })
    const parts = jpeg.toString("base64").match(/.{1,1600}/g)
    for (const chunk of parts) console.log("preview-" + label + " " + chunk)
  }
  for (const [plan, width, height] of [["short",390,844],["long",1280,800]]) {
    await page.setViewportSize({width, height})
    const response = await page.goto(origin + "/?plan=" + plan + "#client-agreement", {waitUntil:"domcontentloaded"})
    assert.equal(response.status(), 200)
    const dialog = page.locator(".hs-ca-shell")
    await dialog.locator(".hs-ca-email").first().waitFor({timeout:18000})
    await page.evaluate(()=> document.fonts.ready)
    assert.equal(await dialog.locator('[role="tab"][aria-selected="true"]').getAttribute("id"), "ca-tab-" + plan)
    assert.equal(await dialog.locator(".hs-ca-email").first().getAttribute("href"),"mailto:contact.heimer.studios@gmail.com")
    assert.equal(await dialog.locator('button[type="submit"], #ca-sig, #ca-name').count(),0)
    await preview(plan)
    await dialog.locator(".hs-ca-jump").first().click()
    await preview(plan + "-form")
    await dialog.locator("#ca-fee").fill("12000")
    assert((await dialog.locator(".hs-ca-sched").textContent()).includes(plan === "short" ? "₹4,800" : "₹12,000"))
    await dialog.locator(".hs-ca-sched").evaluate(e=>e.scrollIntoView({block:"start"}))
    if (plan === "short") await preview("payments")
    console.log("Live check passed for " + plan + " at " + width)
    page.once("dialog", d=>d.accept())
    await dialog.locator(".hs-sc-btn").click()
    await dialog.waitFor({state:"detached",timeout:4000})
  }
} finally { await browser.close() }

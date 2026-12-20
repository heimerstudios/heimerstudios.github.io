import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
  await checkHeadingMotion(browser,'http://127.0.0.1:46321')
  const page = await browser.newPage({ reducedMotion: 'reduce' })
  const failures = []
  page.on('pageerror', error => failures.push(error.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    return url.hostname === '127.0.0.1' && route.request().method() === 'GET' ? route.continue() : route.abort()
  })
  await page.goto('http://127.0.0.1:46321/#client-agreement')
  const dialog = page.locator('.hs-ca-shell')
  await dialog.waitFor({ state: 'visible', timeout: 15000 })
  assert.equal(await dialog.locator('.hs-ca-email').first().getAttribute('href'), 'mailto:contact.heimer.studios@gmail.com')
  await page.evaluate(() => document.fonts.ready)
  const checkGeometry = async (size, plan) => {
    const issues = await dialog.evaluate(el => {
      const bad = []
      const scope = el.querySelector('.hs-ca')
      if (scope.scrollWidth > scope.clientWidth + 1) bad.push('Horizontal overflow')
      for (const e of el.querySelectorAll('.hs-ca-type, .hs-ca-type h3, .hs-hire-reader, .hs-hire-tablewrap, .hs-hire-tabs, .hs-hire-field, .hs-ca-sched, .hs-ca-group, .hs-ca-sechead, .hs-ca-email')) {
        if (e.scrollWidth > e.clientWidth + 2) bad.push('Overflow ' + e.className + ' ' + e.scrollWidth + '/' + e.clientWidth)
      }
      for (const e of el.querySelectorAll('button, input:not([tabindex="-1"]), select, textarea')) {
        const rect = e.getBoundingClientRect()
        if (rect.width === 0 || rect.left < -1 || rect.right > innerWidth + 1) bad.push('Outside ' + (e.id || e.className))
      }
      const fee = el.querySelector('#ca-fee').getBoundingClientRect()
      const quote = el.querySelector('#ca-quote').getBoundingClientRect()
      if (innerWidth > 740 && Math.abs(fee.y - quote.y) > 1) bad.push('Fee and quote misaligned')
      const term = el.querySelector('#ca-term, #ca-rounds').getBoundingClientRect()
      const name = el.querySelector('#ca-brand, #ca-proj').getBoundingClientRect()
      if (innerWidth > 740 && Math.abs(term.y - name.y) > 1) bad.push('Order controls misaligned')
      if (innerWidth <= 740 && term.y < name.bottom) bad.push('Order controls overlap')
      if (innerWidth <= 600 && getComputedStyle(el.querySelector('.hs-ca-sched td')).display !== 'block') bad.push('Table layout did not stack')
      return bad
    })
    console.log(size + 'px ' + plan + ' ' + (issues.join(', ') || 'passed'))
    failures.push(...issues)
  }
  for (const width of [320, 375, 390, 430, 600, 740, 768, 820, 1024, 1440]) {
    await page.setViewportSize({width, height:width===820?390:850})
    for (const plan of ['short','long']) {
      await dialog.getByRole('radio',{name:plan==='short'?/short-term project/i:/long-term retainer/i}).click()
      assert.equal(await dialog.locator('#ca-sig,#ca-email,button[type=submit]').count(),0)
      await dialog.locator('#ca-fee').fill('₹12,000')
      await dialog.locator('.hs-ca-sched').waitFor()
      assert((await dialog.locator('.hs-ca-sched').textContent()).includes(plan==='short'?'₹4,800':'₹12,000'))
      for (const tab of ['key','common','short','long']) {
        await dialog.locator('#ca-tab-'+tab).click()
        assert.equal(await dialog.locator('#ca-document').getAttribute('aria-labelledby'),'ca-tab-'+tab)
        const overflow = await dialog.locator('#ca-document').evaluate(e=>e.scrollWidth-e.clientWidth)
        if (overflow>1) failures.push([width,plan,tab,overflow])
      }
      await checkGeometry(width,plan)
      await dialog.locator('button.hs-ca-jump').click()
      const top = (await dialog.locator('#ca-s3').boundingBox()).y
      const header = await dialog.locator('.hs-ca-bar').boundingBox()
      if (top<header.y+header.height-2 || top>850) failures.push('Jump offset '+top)
    }
  }
  page.on('dialog', d=>d.accept())
  await page.keyboard.press('Escape')
  await dialog.waitFor({state:'detached',timeout:4000})
  assert.deepEqual(failures, [])
} finally { await browser.close() }

async function checkHeadingMotion(browser, origin) {
  for (const [width, touch] of [[1280,false],[390,true],[320,true]]) {
    const view = await browser.newPage({
      viewport: {width,height:844}, hasTouch: touch, isMobile: touch, reducedMotion: 'no-preference',
    })
    try {
      await view.route('**/*', r => r.request().method() === "GET" && new URL(r.request().url()).origin === origin && r.request().resourceType() !== "media" ? r.continue() : r.abort())
      await view.goto(origin + '/?plan=short#client-agreement', { waitUntil:'domcontentloaded' })
      const title = view.locator('.hs-ca-hero h1')
      await title.locator('[data-active="reveal"]').first().waitFor({state:'attached', timeout:10000})
      await view.evaluate(()=>document.fonts.ready)
      const geometry = () => title.evaluate(el=> {
        const {x,y,width,height}=el.getBoundingClientRect()
        const boxes=[...el.querySelectorAll('.scramble-slot')].map(e=>e.getBoundingClientRect())
        return {x,y,width,height, outside:boxes.some(b=>b.left<0||b.right>innerWidth+1), lines:new Set(boxes.map(b=>Math.round(b.y))).size}
      })
      const first = await geometry()
      assert.equal(first.outside,false)
      assert(first.lines <= (touch ? 2 : 1))
      await view.waitForFunction(()=> {
        const title=document.querySelector('.hs-ca-hero h1')
        return title && !title.querySelector('[data-active]') && [...title.querySelectorAll('.scramble-glyph')].map(c=>c.textContent).join('') === 'CLIENTSERVICEAGREEMENT'
      }, null, {timeout:5000})
      assert.deepEqual(await geometry(),first)
      console.log('Scramble and stable layout passed',width,first.lines)
      if (!touch) {
        const headings = view.locator('.hs-ca-sechead h2')
        assert.equal(await headings.count(),4)
        for (const h of await headings.all()) {
          await h.evaluate(e=>e.scrollIntoView({block:'center'}))
          await view.mouse.move(2,2)
          await h.hover()
          await view.waitForFunction(el=>getComputedStyle(el).textShadow.includes('36px'), await h.elementHandle(), {timeout:2500})
          console.log('Bloom passed',await h.innerText())
          await view.mouse.move(2,2)
          await view.waitForFunction(el=>!getComputedStyle(el).textShadow.includes('36px'), await h.elementHandle(), {timeout:2500})
        }
      }
    } finally { await view.close() }
  }
}

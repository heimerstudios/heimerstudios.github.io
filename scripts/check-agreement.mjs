import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome', headless: true })
try {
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

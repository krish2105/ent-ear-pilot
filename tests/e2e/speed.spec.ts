// Measures, does not judge. Turn the model for 4 seconds and count the frames the page draws.
import { test, type Browser } from '@playwright/test'
import { button, open, settled } from './help'

const SCREENS = [
  { name: 'laptop 1440x900, 2 pixels per point', viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 },
  { name: 'projector 1920x1080, 1 pixel per point', viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 },
]
async function measure(browser: Browser, screen: typeof SCREENS[number], everything: boolean) {
  const page = await browser.newPage({ ...screen, baseURL: 'http://127.0.0.1:4173' })
  const t0 = Date.now()
  await open(page)
  const ready = Date.now() - t0
  if (everything) {
    for (const id of ['temporal_bone', 'dura', 'carotid_artery', 'cochlear_nerve', 'external_auditory_canal']) await page.locator(`[data-see="${id}"]`).click()
    await button(page, 'Cut').click()
    await page.getByRole('checkbox', { name: 'Y', exact: true }).check()
    await settled(page)
  }
  await page.evaluate(() => {
    const times: number[] = []
    Object.assign(window, { times })
    const tick = (t: number) => { times.push(t); requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
    // One small turn per frame, sent from inside the page so that the test tool is not what is measured.
    const canvas = document.querySelector('canvas')!
    const send = (type: string, x: number) => canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: 450, button: 0, buttons: 1, pointerId: 1, bubbles: true, pointerType: 'mouse' }))
    canvas.setPointerCapture = () => {}
    canvas.releasePointerCapture = () => {}
    send('pointerdown', 700)
    let x = 700
    const turn = () => { x += 2; send('pointermove', x); requestAnimationFrame(turn) }
    turn()
  })
  await page.waitForTimeout(4000)
  const gaps = await page.evaluate(() => { const t = (window as unknown as { times: number[] }).times; return t.slice(1).map((v, i) => v - t[i]!).sort((a, b) => a - b) })
  const mean = gaps.reduce((a, b) => a + b) / gaps.length
  console.log(`${screen.name}, ${everything ? 'all 13 structures and one cut' : 'as it opens'}: ${(1000 / mean).toFixed(0)} frames/s, 95% of frames within ${gaps[Math.floor(gaps.length * 0.95)]!.toFixed(1)} ms, opened in ${ready} ms`)
  await page.screenshot({ path: `test-results/speed-${screen.viewport.width}-${everything}.png` })
  await page.close()
}
for (const screen of SCREENS) for (const everything of [false, true]) {
  test(`${screen.name} ${everything}`, async ({ browser }) => measure(browser, screen, everything))
}

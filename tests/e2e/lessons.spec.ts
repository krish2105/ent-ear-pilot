import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { about, button, changed, moved, open, picture, settled } from './help'

type Step = { title: string; text: string; photos?: string[]; drawing?: string; motion?: true }
type Lesson = { id: string; group: string; title: string; objective: string; nmc_codes: string[]; further_reading: string; steps: Step[] }
const lessons: Lesson[] = JSON.parse(readFileSync('data/lessons.draft.json', 'utf8')).lessons
const MOTION = 'Schematic motion, greatly exaggerated'
const HEALTHY = 'Healthy ear model. The disease is not shown on it.'

async function start(page: Page, title: string, step = 1) {
  await button(page, 'Lessons').click()
  await button(page, title).click()
  for (let i = 1; i < step; i++) await button(page, 'Next').click()
}

for (const lesson of lessons) {
  test(`lesson ${lesson.id}: every step shows its text, source, status, pictures and labels`, async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', e => errors.push(String(e)))
    page.on('request', r => { if (!/^(http:\/\/127\.0\.0\.1:4173\/|data:|blob:)/.test(r.url())) errors.push(`left the machine: ${r.url()}`) })
    await open(page)
    await start(page, lesson.title)
    const list = page.getByRole('navigation')
    for (const words of [lesson.objective, `NMC ${lesson.nmc_codes.join(', ')}`, `Further reading: ${lesson.further_reading}`]) await expect(list).toContainText(words)
    for (const [i, step] of lesson.steps.entries()) {
      if (i) await button(page, 'Next').click()
      await expect(about(page).getByRole('heading')).toHaveText(step.title)
      await expect(about(page)).toContainText(step.text)
      expect(await about(page).getByRole('link').count()).toBeGreaterThan(0)
      await expect(about(page)).toContainText('Draft, needs faculty review')
      const aside = page.getByRole('complementary')
      await expect(aside.locator('figure > .photo img')).toHaveCount(step.photos?.length ?? 0)
      for (const image of await aside.locator('figure > .photo img').all()) {
        await expect.poll(() => image.evaluate((e: HTMLImageElement) => e.naturalWidth)).toBeGreaterThan(300)
      }
      await expect(aside.getByText('Schematic, not to scale')).toHaveCount(step.drawing ? 1 : 0)
      await expect(page.getByText(HEALTHY)).toHaveCount(lesson.group === 'disease' ? 1 : 0)
      await expect(page.getByText(MOTION)).toHaveCount(lesson.group === 'hearing' ? 1 : 0)
      if (step.title === 'Principles of management') await expect(about(page)).toContainText('No doses, and no advice for a patient.')
    }
    await expect(button(page, 'Next')).toBeDisabled()
    expect(Object.keys(await settled(page)).length).toBeGreaterThan(0)
    expect(errors).toEqual([])
  })
}

test('a step looks the same however one arrives, and Reset brings it back', async ({ page }) => {
  await open(page)
  await start(page, 'Acute otitis media')
  const first = await settled(page)
  await button(page, 'Next').click()
  await settled(page)
  await button(page, 'Previous').click()
  expect(moved(first, await settled(page))).toBeLessThan(1.5)
  await page.locator('[data-stage]').focus()
  for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight')
  expect(moved(first, await settled(page))).toBeGreaterThan(20)
  await button(page, 'Reset').click()
  expect(moved(first, await settled(page))).toBeLessThan(1.5)
})

test('Page Up, Page Down and Escape work, and leaving restores the explorer', async ({ page }) => {
  await open(page)
  await start(page, 'Cholesteatoma')
  await page.keyboard.press('PageDown')
  await expect(about(page).getByRole('heading')).toHaveText('An early warning')
  await page.keyboard.press('PageUp')
  await expect(about(page).getByRole('heading')).toHaveText('Where it starts')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('heading', { name: 'Diseases' })).toBeVisible()
  await button(page, 'Leave lessons').click()
  await expect(page.locator('[data-pick="incus"]')).toBeVisible()
  await expect(page.getByText(HEALTHY)).toHaveCount(0)
})

test('a photograph opens large with its credit, and closes', async ({ page }) => {
  await open(page)
  await start(page, 'Otitis media with effusion (glue ear)', 2)
  await button(page, 'Enlarge: Otitis media with effusion').click()
  const large = page.getByRole('dialog')
  await expect(large).toBeVisible()
  await expect(large.getByRole('link', { name: 'Michael Hawke MD' })).toBeVisible()
  expect((await large.locator('img').boundingBox())!.height).toBeGreaterThan(500)
  await page.keyboard.press('Escape')
  await expect(large).toHaveCount(0)
  await expect(about(page).getByRole('heading')).toHaveText('What you see')         // Escape closed only the photograph
})

test('Healthy and Disease change the drawing', async ({ page }) => {
  await open(page)
  await start(page, 'Acute otitis media', 4)
  const drawing = page.getByRole('complementary').getByRole('img')
  await expect(drawing).toContainText('Pus')
  await button(page, 'Healthy').click()
  await expect(drawing).not.toContainText('Pus')
  await expect(drawing).toContainText('Air')
})

test('the pitch slider moves the peak towards the base for high notes', async ({ page }) => {
  await open(page)
  await start(page, 'The journey of sound', 6)
  const peak = async () => (await page.locator('.d-peak').boundingBox())!.x
  const slider = page.getByRole('slider', { name: 'Pitch' })
  await slider.fill('0')
  const low = await peak()
  await slider.fill('1')
  expect(low - await peak()).toBeGreaterThan(100)
})

test('reduced motion: a still moved position, nothing runs', async ({ page }) => {
  await open(page)
  await start(page, 'The journey of sound', 2)
  await button(page, 'Labels').click()
  await settled(page)
  const rest = await picture(page)
  await expect(button(page, 'Play')).toHaveCount(0)
  await button(page, 'Show moved').click()
  await page.waitForTimeout(400)
  const one = await picture(page)
  await page.waitForTimeout(400)
  expect(await changed(page, rest, one)).toBeGreaterThan(0.004)
  expect(await changed(page, one, await picture(page))).toBe(0)
  await expect(page.getByText(MOTION)).toBeVisible()
  await button(page, 'Show at rest').click()
  await page.waitForTimeout(400)
  expect(await changed(page, rest, await picture(page))).toBeLessThan(0.002)
})

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } })
  test('Play moves the model under its label on every motion step, Pause stops it', async ({ page }) => {
    await open(page)
    await start(page, 'The journey of sound', 2)
    await button(page, 'Labels').click()
    await button(page, 'Play').click()
    for (let step = 2; step <= 4; step++) {
      if (step > 2) await button(page, 'Next').click()
      await page.waitForTimeout(1300)                     // the camera has arrived
      let most = 0, last = await picture(page)
      for (let i = 0; i < 4; i++) {
        await expect(page.getByText(MOTION)).toBeInViewport()
        await page.waitForTimeout(230)
        const now = await picture(page)
        most = Math.max(most, await changed(page, last, now))
        last = now
      }
      expect(most, `step ${step}`).toBeGreaterThan(0.002)
    }
    await button(page, 'Pause').click()
    await page.waitForTimeout(500)
    const still = await picture(page)
    await page.waitForTimeout(500)
    expect(await changed(page, still, await picture(page))).toBe(0)
  })
  test('the spread view and measuring stop the motion', async ({ page }) => {
    await open(page)
    await start(page, 'The journey of sound', 3)
    for (const tool of ['Spread apart', 'Measure']) {
      await button(page, 'Play').click()
      await button(page, tool).click()
      await expect(button(page, 'Play')).toHaveAttribute('aria-pressed', 'false')
    }
  })
})

for (const theme of ['dark', 'light']) test(`no accessibility faults in lessons, ${theme}`, async ({ page }) => {
  await open(page)
  if (theme === 'light') await button(page, 'Light mode').click()
  const faults = async () => (await new AxeBuilder({ page }).analyze()).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)
  await button(page, 'Lessons').click()
  expect(await faults()).toEqual([])
  await button(page, 'Acute otitis media').click()
  await button(page, 'Next').click()
  expect(await faults()).toEqual([])
  await button(page, 'Enlarge: Healthy eardrum').click()
  expect(await faults()).toEqual([])
  await page.keyboard.press('Escape')
  await button(page, 'Next').click()
  await button(page, 'Next').click()
  expect(await faults()).toEqual([])
  await button(page, 'All lessons').click()
  await button(page, 'The journey of sound').click()
  for (let i = 1; i < 6; i++) await button(page, 'Next').click()
  expect(await faults()).toEqual([])
})

for (const [width, height] of [[1280, 720], [1366, 768], [1440, 900], [1920, 1080]] as const) {
  test(`nothing overlaps or runs off the screen at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await open(page)
    const faults: string[] = []
    await button(page, 'Lessons').click()
    for (const lesson of lessons) {
      await button(page, lesson.title).click()
      for (const [i] of lesson.steps.entries()) {
        if (i) await button(page, 'Next').click()
        faults.push(...await page.evaluate(at => {
          const parts = ['.list', '.about', '.aside', '.tools', '.status p, .status .links'].flatMap(s => [...document.querySelectorAll(s)].map(e => ({ s, r: e.getBoundingClientRect() })))
          const out = parts.filter(p => p.r.bottom > innerHeight + 1 || p.r.right > innerWidth + 1 || p.r.top < -1).map(p => `${at} ${p.s} off screen`)
          parts.forEach((a, n) => parts.slice(n + 1).forEach(b => {
            if (a.s !== b.s && Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left) > 2 && Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top) > 2) out.push(`${at} ${a.s} over ${b.s}`)
          }))
          return out
        }, `${lesson.id}.${i + 1}`))
      }
      await button(page, 'All lessons').click()
    }
    expect(faults).toEqual([])
  })
}

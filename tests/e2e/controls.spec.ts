import { expect, test } from '@playwright/test'
import { about, available, button, changed, moved, open, picture, settled } from './help'

const NEXT_TO_NOTHING = 0.002

test('no control on the screen is left out of these tests', async ({ page }) => {
  await open(page)
  await page.locator('[data-pick="incus"]').click()
  await button(page, 'Views').click()
  const names = async () => page.locator('button:visible').evaluateAll(all => all
    .filter(b => !b.matches('[data-pick], [data-see], [data-label]')).map(b => b.getAttribute('aria-label') ?? b.textContent!.trim()))
  expect((await names()).sort()).toEqual(['Classroom', 'Cut', 'Focus', 'Hide', 'Isolate', 'Labels', 'Lessons', 'Light mode', 'Measure', 'Quiz', 'Reset',
    'See through', 'Specimen', 'Spread apart', 'Study', 'View 1', 'View 2', 'View 3', 'View 4', 'View 5', 'View 6', 'Views'].sort())
})

test('Specimen and Study change the look, not the shape, scale or camera', async ({ page }) => {
  const before = await open(page), a = await picture(page)
  await button(page, 'Study').click()
  const after = await settled(page), b = await picture(page)
  expect(await changed(page, a, b)).toBeGreaterThan(0.1)
  expect(Object.keys(after)).toEqual(Object.keys(before))
  expect(moved(before, after)).toBeLessThan(0.01)           // same surface point at the same pixel for every structure
  await expect(page.getByText('Teaching colours')).toBeVisible()
  await button(page, 'Specimen').click()
  await settled(page)
  expect(await changed(page, a, await picture(page))).toBeLessThan(NEXT_TO_NOTHING)
  await expect(page.getByText('Colour from a prepared specimen, illustrative lighting')).toBeVisible()
})

test('Light mode and Dark mode switch, move nothing, and are remembered', async ({ page }) => {
  const before = await open(page)
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await button(page, 'Light mode').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(moved(before, await settled(page))).toBeLessThan(0.01)
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await button(page, 'Dark mode').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
})

test('each of the six views looks from another side', async ({ page }) => {
  await open(page)
  await button(page, 'Labels').click()
  await button(page, 'Views').click()
  const seen: string[] = []
  for (let i = 1; i <= 6; i++) {
    await button(page, `View ${i}`).click()
    await settled(page)
    const now = await picture(page)
    for (const old of seen) expect(await changed(page, old, now)).toBeGreaterThan(0.03)
    seen.push(now)
  }
})

test('each cut works: on, slider and flip', async ({ page }) => {
  await open(page)
  await button(page, 'Labels').click()
  await button(page, 'Cut').click()
  await settled(page)
  for (const axis of ['X', 'Y', 'Z']) {
    const slider = page.getByLabel(`Position of cut ${axis}`), flip = button(page, `Other side of cut ${axis}`)
    await expect(slider).toBeDisabled()
    await expect(flip).toBeDisabled()
    const whole = await picture(page)
    await page.getByRole('checkbox', { name: axis, exact: true }).check()
    await settled(page)
    const cut = await picture(page)
    expect(await changed(page, whole, cut)).toBeGreaterThan(0.01)
    const [min, max] = [Number(await slider.getAttribute('min')), Number(await slider.getAttribute('max'))]
    await slider.fill((Math.round((min + (max - min) * 0.35) * 10) / 10 + min % 0.1).toFixed(6)).catch(() => slider.press('PageDown'))
    await settled(page)
    expect(await changed(page, cut, await picture(page))).toBeGreaterThan(0.005)
    const near = await picture(page)
    await flip.click()
    await settled(page)
    expect(await changed(page, near, await picture(page))).toBeGreaterThan(0.01)
    await page.getByRole('checkbox', { name: axis, exact: true }).uncheck()
    await settled(page)
    expect(await changed(page, whole, await picture(page))).toBeLessThan(NEXT_TO_NOTHING)
  }
})

test('Measure gives a distance in mm that does not depend on the view', async ({ page }) => {
  const dots = await open(page)
  await button(page, 'Measure').click()
  await expect(page.getByText('Pick the first point on the model.')).toBeVisible()
  await page.mouse.click(...dots.malleus!)
  await expect(page.getByText('Pick the second point.')).toBeVisible()
  await page.mouse.click(...dots.facial_nerve!)
  const answer = page.locator('[data-measure]')
  await expect(answer).toHaveText(/^\d+\.\d mm$/)
  const text = await answer.textContent()
  expect(parseFloat(text!)).toBeGreaterThan(5)
  expect(parseFloat(text!)).toBeLessThan(40)
  await button(page, 'Views').click()
  await button(page, 'View 3').click()
  await settled(page)
  await expect(answer).toHaveText(text!)
  await expect(about(page)).not.toHaveAttribute('data-selected')      // measuring does not select
  await button(page, 'Measure').click()
  await expect(answer).toHaveCount(0)
})

test('Spread apart moves the parts and shows its label the whole time', async ({ page }) => {
  await open(page)
  const label = page.getByText('Displaced educational view')
  await expect(label).toHaveCount(0)
  const a = await picture(page)
  await button(page, 'Spread apart').click()
  await expect(label).toBeInViewport()
  await settled(page)
  expect(await changed(page, a, await picture(page))).toBeGreaterThan(0.05)
  await page.locator('[data-pick="incus"]').click()
  for (const step of ['Study', 'Labels', 'Views', 'View 2', 'Focus', 'Isolate', 'Cut', 'Light mode', 'Classroom', 'Next', 'Leave classroom']) {
    await button(page, step).click()
    await expect(label, `after ${step}`).toBeInViewport()
  }
  await button(page, 'Measure').click()                    // distances would be wrong here, so the parts go back
  await expect(label).toHaveCount(0)
  await expect(button(page, 'Spread apart')).toHaveAttribute('aria-pressed', 'false')
})

test('Labels, Hide, Show, See through, Isolate, Focus and Reset', async ({ page }) => {
  const first = await open(page), start = await picture(page)
  expect(Object.keys(first).length).toBeGreaterThanOrEqual(7)
  await page.locator('[data-pick="tympanic_membrane"]').click()
  await button(page, 'Labels').click()
  expect(Object.keys(await settled(page))).toEqual(['tympanic_membrane'])      // only the selected one stays
  const solid = await picture(page)
  await button(page, 'See through').click()
  await settled(page)
  expect(await changed(page, solid, await picture(page))).toBeGreaterThan(0.02)
  await button(page, 'Focus').click()
  expect(moved(first, await settled(page))).toBeGreaterThan(5)
  await button(page, 'Labels').click()
  await button(page, 'Isolate').click()
  expect(Object.keys(await settled(page))).toEqual(['tympanic_membrane'])
  await button(page, 'Isolate').click()
  await button(page, 'Hide').click()
  await expect(about(page)).not.toHaveAttribute('data-selected')
  expect(Object.keys(await settled(page))).not.toContain('tympanic_membrane')
  await button(page, 'Show Tympanic membrane').click()
  expect(Object.keys(await settled(page))).toContain('tympanic_membrane')
  await button(page, 'Hide Tympanic membrane').click()
  await button(page, 'Reset').click()
  await settled(page)
  expect(await changed(page, start, await picture(page))).toBeLessThan(NEXT_TO_NOTHING)
})

test('the list can show and hide every structure', async ({ page }) => {
  await open(page)
  for (const s of available) {
    const see = page.locator(`[data-see="${s.id}"]`), before = await see.getAttribute('aria-pressed')
    await see.click()
    await expect(see).toHaveAttribute('aria-pressed', before === 'true' ? 'false' : 'true')
  }
})

test('Classroom shows one structure at a time with previous, next and leave', async ({ page }) => {
  await open(page)
  await page.locator('[data-pick="malleus"]').click()
  await button(page, 'Classroom').click()
  await expect(page.locator('[data-area="list"], [data-area="tools"]')).toHaveCount(0)
  expect(Object.keys(await settled(page))).toEqual(['malleus'])
  const order = available.map(s => s.id), at = order.indexOf('malleus')
  await button(page, 'Next').click()
  await expect(about(page)).toHaveAttribute('data-selected', order[at + 1]!)
  await button(page, 'Previous').click()
  await expect(about(page)).toHaveAttribute('data-selected', 'malleus')
  await page.keyboard.press('PageDown')                    // what a slide clicker sends
  await expect(about(page)).toHaveAttribute('data-selected', order[at + 1]!)
  await button(page, 'Leave classroom').click()
  await expect(page.locator('[data-area="list"]')).toBeVisible()
})

test('the model can be turned, zoomed and worked with keys', async ({ page }) => {
  const first = await open(page)
  await page.locator('[data-stage]').focus()
  await page.keyboard.press('ArrowRight')
  const turned = await settled(page)
  expect(moved(first, turned)).toBeGreaterThan(3)
  await page.keyboard.press('+')
  expect(moved(turned, await settled(page))).toBeGreaterThan(1)
  await page.keyboard.press('r')
  expect(moved(first, await settled(page))).toBeLessThan(1)
  await page.mouse.move(800, 450)
  await page.mouse.down()
  await page.mouse.move(1100, 470, { steps: 5 })
  await expect(page.locator('[data-labels]')).toHaveAttribute('data-stale')      // old labels do not point at the wrong part
  await page.mouse.up()
  expect(moved(first, await settled(page))).toBeGreaterThan(3)
  await expect(page.locator('[data-labels]')).not.toHaveAttribute('data-stale')
  await expect(about(page)).not.toHaveAttribute('data-selected')      // turning is not a click
  await page.locator('[data-pick="incus"]').click()
  await page.locator('[data-stage]').focus()
  await page.keyboard.press('i')
  expect(Object.keys(await settled(page))).toEqual(['incus'])
  await page.keyboard.press('i')
  await page.keyboard.press('h')
  await expect(page.locator('[data-see="incus"]')).toHaveAttribute('aria-pressed', 'false')
})

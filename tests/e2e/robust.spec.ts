import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { about, available, button, open, settled } from './help'

test('one missing model file does not break the page', async ({ page }) => {
  await page.route(/incus.*\.glb/, r => r.fulfill({ status: 404, body: '' }))
  const dots = await open(page)
  expect(dots.incus).toBeUndefined()
  expect(dots.malleus).toBeTruthy()
  await expect(page.getByText('File missing')).toHaveCount(1)
  await page.locator('[data-pick="incus"]').click()
  await expect(about(page)).toContainText('could not be loaded')
  await page.locator('[data-pick="malleus"]').click()
  await expect(about(page)).toHaveAttribute('data-selected', 'malleus')
})

test('without any model files the list and the text still work', async ({ page }) => {
  await page.route(/\/models\//, r => r.abort())
  await page.goto('/')
  await expect(page.getByText('The model files could not be found on this machine.')).toBeVisible()
  await page.locator('[data-pick="stapes"]').click()
  await expect(about(page).getByRole('heading')).toHaveText('Stapes')
})

test('nothing is fetched from the internet and nothing goes wrong in the console', async ({ page }) => {
  const outside: string[] = [], errors: string[] = []
  page.on('request', r => { if (!/^(http:\/\/127\.0\.0\.1:4173|data:|blob:)/.test(r.url())) outside.push(r.url()) })
  page.on('pageerror', e => errors.push(String(e)))
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  await open(page)
  for (const s of available) await page.locator(`[data-pick="${s.id}"]`).click()
  await settled(page)
  await page.getByRole('link', { name: 'Sources' }).click()
  await expect(page.getByRole('heading', { name: 'Sources and limits' })).toBeVisible()
  await page.getByRole('link', { name: 'Back to the ear' }).click()
  await settled(page)
  expect(outside).toEqual([])
  expect(errors).toEqual([])
})

for (const theme of ['dark', 'light']) {
  test(`accessibility rules hold in ${theme} mode`, async ({ page }) => {
    await page.addInitScript(t => localStorage.setItem('theme', t), theme)
    await open(page)
    await page.locator('[data-pick="incus"]').click()
    await button(page, 'Cut').click()
    await settled(page)
    const check = () => new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze()
    const brief = (r: Awaited<ReturnType<typeof check>>) => r.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)
    expect(brief(await check())).toEqual([])
    await page.getByRole('link', { name: 'Sources' }).click()
    await expect(page.getByRole('heading', { name: 'Sources and limits' })).toBeVisible()
    expect(brief(await check())).toEqual([])
  })
}

test('phone: nothing sticks out, and the tools work', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await open(page)
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
  await page.locator('[data-pick="stapes"]').click()
  await expect(about(page).getByRole('heading')).toBeInViewport()
  await button(page, 'Cut').click()
  await expect(button(page, 'Other side of cut Z')).toBeInViewport()
  await button(page, 'Reset').click()
})

test('a browser that refuses storage still gets the whole app', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('refused', 'SecurityError') } }))
  await open(page)
  await button(page, 'Light mode').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await button(page, 'Quiz').click()
  await expect(page.getByRole('heading', { name: 'Quiz' })).toBeVisible()
})

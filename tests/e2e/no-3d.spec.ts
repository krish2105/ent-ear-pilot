import { expect, test } from '@playwright/test'
import { about, available, missing } from './help'

test('without WebGL the app is a list with text', async ({ page }) => {
  await page.goto('/')
  expect(await page.evaluate(() => !!document.createElement('canvas').getContext('webgl2'))).toBe(false)
  await expect(page.getByText('This browser cannot show 3D.')).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await page.getByText(`No model of their own (${missing.length})`).click()
  for (const s of [...available, ...missing]) {
    await page.locator(`[data-pick="${s.id}"]`).click()
    await expect(about(page).getByRole('heading')).toHaveText(s.label)
    expect((await about(page).innerText()).length).toBeGreaterThan(s.label.length + 40)
    await expect(about(page).getByRole('button')).toHaveCount(0)
  }
})

test('without WebGL the lessons still show text, photographs and drawings', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Lessons', exact: true }).click()
  await page.getByRole('button', { name: 'Acute otitis media', exact: true }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByRole('complementary').locator('figure > .photo img')).toHaveCount(2)
  await page.getByRole('button', { name: 'Next' }).click()
  await page.getByRole('button', { name: 'Next' }).click()
  await expect(page.getByText('Schematic, not to scale')).toBeVisible()
  await expect(about(page)).toContainText('Draft, needs faculty review')
})

test('without WebGL the questions work and the spotters are not offered', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Quiz', exact: true }).click()
  await expect(page.getByText('The spotters need 3D')).toBeVisible()
  await expect(page.getByRole('button', { name: /^(Name this|Find the) structure/ })).toHaveCount(0)
  await page.getByRole('button', { name: /^Anatomy and hearing/ }).click()
  await page.locator('[data-option]').first().click()
  await expect(page.getByRole('status').filter({ hasText: 'Draft, needs faculty review' })).toBeVisible()
})

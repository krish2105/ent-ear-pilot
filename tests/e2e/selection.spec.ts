import { expect, test } from '@playwright/test'
import { about, available, button, missing, open, settled } from './help'

for (const s of available) {
  test(`clicking the model selects ${s.id}`, async ({ page }) => {
    await open(page)
    await page.locator(`[data-pick="${s.id}"]`).click()
    await button(page, 'Focus').click()
    await settled(page)
    await page.locator('[data-stage]').focus()
    await page.keyboard.press('Escape')
    await expect(about(page)).not.toHaveAttribute('data-selected')
    const dot = (await settled(page))[s.id]
    expect(dot, 'the structure can be seen').toBeTruthy()
    await page.mouse.click(...dot!)            // a real click on the 3D picture

    // Model, list, label and explanation agree.
    await expect(about(page)).toHaveAttribute('data-selected', s.id)
    await expect(about(page).getByRole('heading')).toHaveText(s.label)
    await expect(page.locator('[data-pick][aria-current]')).toHaveCount(1)
    await expect(page.locator(`[data-pick="${s.id}"]`)).toHaveAttribute('aria-current', 'true')
    await settled(page)
    await expect(page.locator('button[data-label].on')).toHaveCount(1)
    await expect(page.locator(`button[data-label="${s.id}"]`)).toHaveClass(/on/)
  })
}

test('a label button and the search select the same way as the list', async ({ page }) => {
  await open(page)
  await page.locator('button[data-label="incus"]').click()
  await expect(about(page)).toHaveAttribute('data-selected', 'incus')
  await expect(page.locator('[data-pick="incus"]')).toHaveAttribute('aria-current', 'true')
  await page.getByRole('searchbox').fill('stap')
  await expect(page.locator('[data-pick]')).toHaveText(['Stapes', ...missing.filter(m => /stap/i.test(m.label)).map(m => m.label)])
  await page.getByRole('searchbox').press('Enter')
  await expect(about(page)).toHaveAttribute('data-selected', 'stapes')
  await page.getByRole('searchbox').fill('zzz')
  await expect(page.getByText('No structure has “zzz” in its name.')).toBeVisible()
})

test('structures without a model are listed with the reason', async ({ page }) => {
  await open(page)
  await page.getByText(`No model of their own (${missing.length})`).click()
  for (const s of missing) {
    await page.locator(`[data-pick="${s.id}"]`).click()
    await expect(about(page).getByRole('heading')).toHaveText(s.label)
    await expect(about(page)).toContainText(
      s.status === 'unavailable' ? 'There is no scan of this structure' : s.status === 'inside_other_mesh' ? 'It seems to be part of the model' : 'comes from a different person')
    await expect(about(page).getByRole('button')).toHaveCount(0)      // nothing to press, so no buttons
    await expect(page.locator(`[data-see="${s.id}"]`)).toHaveCount(0)
  }
})

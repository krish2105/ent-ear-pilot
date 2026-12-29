import { readFileSync } from 'node:fs'
import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'
import { button, open, settled, structures } from './help'

type Question = { id: string; question: string; options: string[]; answer: number; explanation: string; photo?: string }
const questions: Question[] = JSON.parse(readFileSync('data/questions.draft.json', 'utf8')).questions
const photos: { id: string; title: string; file: string }[] = JSON.parse(readFileSync('data/photos.json', 'utf8')).photos
const quiz = (page: Page) => page.getByRole('region', { name: 'Quiz' })
const PRACTICE = 'Practice only. This does not certify a skill.'

const mode = (page: Page, name: RegExp) => quiz(page).getByRole('button', { name }).click()
async function begin(page: Page, name: RegExp) {
  await open(page)
  await button(page, 'Quiz').click()
  await mode(page, name)
}
const forward = (page: Page) => quiz(page).getByRole('button', { name: /^(Next|See the result)$/ })
/** The question on the screen, from the data file. */
async function current(page: Page): Promise<Question> {
  const text = await quiz(page).getByRole('heading').innerText(), options = await quiz(page).locator('[data-option]').allInnerTexts()
  return questions.find(q => q.question === text && [...q.options].sort().join() === [...options].sort().join())!
}

for (const right of [true, false]) test(`questions on diseases, all ${right ? 'right' : 'wrong'}`, async ({ page }) => {
  await begin(page, /^Diseases/)
  const count = 10
  for (let i = 0; i < count; i++) {
    await expect(quiz(page)).toContainText(`question ${i + 1} of ${count}`)
    await expect(quiz(page).getByText(PRACTICE)).toBeVisible()
    const q = await current(page), photo = photos.find(p => p.id === q.photo)
    const aside = page.getByRole('complementary')
    await expect(aside.locator('figure > .photo img')).toHaveCount(photo ? 1 : 0)
    if (photo) {
      await expect(aside).not.toContainText(photo.title)                         // the answer is not given away
      await expect(aside.getByRole('img')).toHaveAttribute('alt', 'Photograph for this question')
      await expect(aside).toContainText('CC BY')
    }
    await quiz(page).locator(`[data-option="${right ? q.answer : (q.answer + 1) % 4}"]`).click()
    await expect(quiz(page).getByRole('status')).toContainText(right ? 'Right.' : 'Not quite.')
    await expect(quiz(page).getByRole('status')).toContainText(q.explanation)
    await expect(quiz(page).getByRole('status')).toContainText('Draft, needs faculty review')
    expect(await quiz(page).getByRole('status').getByRole('link').count()).toBeGreaterThan(0)
    await expect(quiz(page).locator('.good')).toContainText(q.options[q.answer]!)
    if (photo) await expect(aside).toContainText(photo.title)
    await forward(page).click()
  }
  await expect(quiz(page).getByRole('heading', { level: 1 })).toHaveText(`${right ? count : 0} of ${count} right`)
  await expect(quiz(page).locator('.again li')).toHaveCount(right ? 0 : count)
  if (right) return
  await quiz(page).getByRole('button', { name: /^Open the lesson/ }).first().click()
  await expect(page.locator('[data-step]')).toBeVisible()
  await expect(quiz(page)).toHaveCount(0)
})

test('Name this structure marks one part without naming it, then names it', async ({ page }) => {
  await begin(page, /^Name this structure/)
  for (let i = 0; i < 4; i++) {
    await settled(page)
    await expect(page.locator('[data-label]')).toHaveText(['?'])
    const id = await page.locator('[data-label]').getAttribute('data-label')
    // Pressing the mark or the model answers nothing.
    await page.locator('[data-label]').click()
    await expect(forward(page)).toHaveCount(0)
    await quiz(page).locator(`[data-option="${id}"]`).click()
    await expect(quiz(page).getByRole('status')).toContainText('Right.')
    await expect(page.locator('[data-label]')).toHaveText([structures.find(s => s.id === id)!.label.replace('CN VII', 'CN\u00a0VII')])
    await forward(page).click()
  }
})

test('Find the structure: a letter, and the model itself, both answer', async ({ page }) => {
  await begin(page, /^Find the structure/)
  await settled(page)
  const names = structures.map(s => s.label)
  for (const text of await page.locator('[data-label]').allInnerTexts()) expect(text).toMatch(/^[A-I]$/)
  const wanted = async () => {
    const label = (await quiz(page).getByRole('heading').innerText()).replace('Find this: ', '')
    expect(names).toContain(label)
    return structures.find(s => s.label === label)!.id
  }
  await quiz(page).locator(`[data-option="${await wanted()}"]`).click()
  await expect(quiz(page).getByRole('status')).toContainText('Right.')
  await forward(page).click()
  // Now press the eardrum on the model.
  const dots = await settled(page), drum = dots.tympanic_membrane!
  const id = await wanted()
  await page.mouse.click(drum[0], drum[1])
  await expect(quiz(page).getByRole('status')).toContainText(id === 'tympanic_membrane' ? 'Right.' : 'You picked: Tympanic membrane.')
})

test('Reset puts the question back, Escape does not end a round', async ({ page }) => {
  await begin(page, /^Name this structure/)
  await settled(page)
  const id = await page.locator('[data-label]').getAttribute('data-label')
  await page.keyboard.press('Escape')
  await page.keyboard.press('h')
  await button(page, 'Spread apart').click()
  await button(page, 'Reset').click()
  await settled(page)
  await expect(page.getByText('Displaced educational view')).toHaveCount(0)
  await expect(page.locator('[data-label]')).toHaveAttribute('data-label', id!)
  await expect(page.locator('[data-label]')).toHaveText('?')
  await button(page, 'Stop this round').click()
  await expect(quiz(page).getByRole('heading', { name: 'Quiz' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('[data-pick="incus"]')).toBeVisible()
  await settled(page)
  await expect(page.locator('[data-label="incus"]')).toHaveText('Incus')                       // names are back
})

test('a whole round with the keyboard, then the result is kept and can be cleared', async ({ page }) => {
  await begin(page, /^Anatomy and hearing/)
  for (let i = 0; i < 8; i++) {
    await expect(quiz(page).getByRole('heading')).toBeFocused()
    await page.keyboard.press('Tab')
    await page.keyboard.press('Enter')
    await expect(forward(page)).toBeFocused()
    await page.keyboard.press('Enter')
  }
  await expect(quiz(page).getByRole('heading', { level: 1 })).toHaveText(/^\d of 8 right$/)
  await page.reload()
  await button(page, 'Quiz').click()
  await expect(quiz(page).locator('.results li')).toHaveCount(1)
  await button(page, 'Clear results').click()
  await expect(quiz(page).locator('.results')).toHaveCount(0)
  await page.reload()
  await button(page, 'Quiz').click()
  await expect(quiz(page).locator('.results')).toHaveCount(0)
})

test('a missing model file is never asked for', async ({ page }) => {
  await page.route(/models\/(malleus|stapes|incus)\.\w+\.glb/, r => r.abort())
  await page.goto('/')
  await button(page, 'Quiz').click()
  await mode(page, /^Name this structure/)
  let asked = 0
  while (asked < 12) {
    await expect(quiz(page).getByRole('heading', { level: 1 })).toBeVisible()
    if (await quiz(page).locator('.score').count()) break
    await expect.poll(() => page.locator('[data-label]').count(), { timeout: 15_000 }).toBe(1)
    expect(['malleus', 'stapes', 'incus']).not.toContain(await page.locator('[data-label]').getAttribute('data-label'))
    await quiz(page).locator('[data-option]').first().click()
    await forward(page).click()
    asked++
  }
  expect(asked).toBe(7)
  await expect(quiz(page).locator('.score')).toHaveText(/ of 7 right/)
})

for (const theme of ['dark', 'light']) test(`no accessibility faults in the quiz, ${theme}`, async ({ page }) => {
  await open(page)
  if (theme === 'light') await button(page, 'Light mode').click()
  const faults = async () => (await new AxeBuilder({ page }).analyze()).violations.map(v => `${v.id}: ${v.nodes.map(n => n.target).join(' | ')}`)
  await button(page, 'Quiz').click()
  expect(await faults()).toEqual([])
  await mode(page, /^Find the structure/)
  await settled(page)
  expect(await faults()).toEqual([])
  await quiz(page).locator('[data-option]').first().click()
  expect(await faults()).toEqual([])
  await button(page, 'Stop this round').click()
  await mode(page, /^Anatomy and hearing/)
  for (let i = 0; i < 8; i++) {
    await quiz(page).locator('[data-option="3"]').click()
    if (i === 0) expect(await faults()).toEqual([])
    await forward(page).click()
  }
  expect(await faults()).toEqual([])
})

for (const [width, height] of [[1280, 720], [1440, 900], [1920, 1080], [390, 844]] as const) {
  test(`the quiz fits at ${width} x ${height}`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    await begin(page, /^Diseases/)
    for (let i = 0; i < 10; i++) {
      await quiz(page).locator('[data-option]').first().click()
      if (width > 760) for (const s of ['.quiz .main', '.quiz .practice', '.verdict']) await expect(page.locator(s)).toBeInViewport({ ratio: 1 })
      const over = await page.evaluate(() => {
        const box = (s: string) => document.querySelector(s)?.getBoundingClientRect(), q = box('.quiz')!, a = box('.aside'), t = box('.status')!
        const hit = (x: DOMRect, y?: DOMRect) => !!y && Math.min(x.right, y.right) - Math.max(x.left, y.left) > 2 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 2
        return { wide: document.documentElement.scrollWidth - innerWidth, clash: hit(q, a) || hit(q, t) }
      })
      expect(over.wide).toBeLessThanOrEqual(0)
      if (width > 760) expect(over.clash).toBe(false)
      await forward(page).click()
    }
  })
}

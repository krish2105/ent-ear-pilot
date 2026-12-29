// The way through docs/DEMO_SCRIPT.md, with the keyboard only, and what a visitor may and may not read on the way.
import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import { about, button, open, settled } from './help'

const lessons: { id: string; title: string; steps: unknown[] }[] = JSON.parse(readFileSync('data/lessons.draft.json', 'utf8')).lessons

/** Presses Tab until the wanted control has the focus, checks that the focus can be seen, and presses Enter. */
async function use(page: Page, name: RegExp) {
  for (let i = 0; i < 120; i++) {
    await page.keyboard.press('Tab')
    const now = await page.evaluate(() => {
      const e = document.activeElement as HTMLElement, s = getComputedStyle(e), box = e.getBoundingClientRect()
      return { name: e.getAttribute('aria-label') ?? e.innerText ?? '', ring: s.outlineStyle !== 'none' && parseFloat(s.outlineWidth) > 0, seen: box.width > 0 && box.bottom > 0 && box.top < innerHeight }
    })
    if (!name.test(now.name.trim())) continue
    expect(now.ring, `focus ring on ${name}`).toBe(true)
    expect(now.seen, `${name} on the screen`).toBe(true)
    return page.keyboard.press('Enter')
  }
  throw new Error(`Tab never reached ${name}`)
}

test('the demo can be given with the keyboard only', async ({ page }) => {
  test.setTimeout(90_000)
  await open(page)
  // Explorer
  await use(page, /^Stapes$/)
  await expect(about(page)).toHaveAttribute('data-selected', 'stapes')
  await page.keyboard.press('f')
  await settled(page)
  await page.keyboard.press('r')
  await use(page, /^Spread apart$/)
  await expect(page.getByText('Displaced educational view')).toBeVisible()
  await use(page, /^Reset$/)
  await expect(page.getByText('Displaced educational view')).toHaveCount(0)
  // Diseases
  await use(page, /^Lessons$/)
  await use(page, /^Acute otitis media/)
  await expect(page.locator('[data-step="D2-1"]')).toBeVisible()
  for (const step of [2, 3, 4]) {
    await page.keyboard.press('PageDown')
    await expect(page.locator(`[data-step="D2-${step}"]`)).toBeVisible()
  }
  await page.keyboard.press('Escape')
  await use(page, /^Cholesteatoma/)
  await page.keyboard.press('PageDown')
  await page.keyboard.press('PageDown')
  await use(page, /^Enlarge: /)
  await expect(page.locator('dialog[open]')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('dialog[open]')).toHaveCount(0)
  await expect(page.locator('[data-step="D5-3"]')).toBeVisible()
  await page.keyboard.press('Escape')
  // The journey of sound
  await use(page, /^The journey of sound/)
  for (const step of [2, 3]) {
    await page.keyboard.press('PageDown')
    await expect(page.locator(`[data-step="L5-${step}"]`)).toBeVisible()
  }
  await use(page, /^(Play|Pause|Show moved|Show at rest)$/)
  // Quiz
  await use(page, /^Quiz$/)
  await use(page, /^Find the structure/)
  await settled(page)
  await use(page, /^B$/)
  await expect(page.getByRole('region', { name: 'Quiz' }).getByRole('status')).toContainText('Draft, needs faculty review')
  await use(page, /^Leave quiz$/)
  // Sources, and back
  await use(page, /^Sources$/)
  await expect(page.getByRole('heading', { name: 'Sources and limits' })).toBeVisible()
  await use(page, /^Back to the ear$/)
  await settled(page)
})

test('the prototype label is always there, and no word claims a review that did not happen', async ({ page }) => {
  test.setTimeout(90_000)
  const read = async (where: string) => {
    const text = await page.locator('body').innerText()
    expect(text, where).toMatch(/Educational prototype awaiting faculty validation/)
    expect(text.match(/\b(certified|validated|approved|endorsed|accredited|clinically proven|guaranteed)\b/gi) ?? [], where).toEqual([])
  }
  await open(page)
  await read('explorer')
  await button(page, 'Classroom').click()
  await read('classroom')
  await button(page, 'Leave classroom').click()
  await button(page, 'Quiz').click()
  await read('quiz')
  await button(page, 'Lessons').click()
  await read('lessons')
  for (const lesson of lessons) {
    await page.locator('nav').getByRole('button', { name: lesson.title }).click()
    for (let i = 1; i <= lesson.steps.length; i++) {
      await expect(page.locator(`[data-step="${lesson.id}-${i}"]`)).toBeVisible()
      await read(`${lesson.id}-${i}`)
      await page.keyboard.press('PageDown')
    }
    await page.keyboard.press('Escape')
  }
  await page.getByRole('link', { name: 'Sources' }).click()
  await expect(page.getByRole('heading', { name: 'Sources and limits' })).toBeVisible()
  await read('sources')
})

test('the Sources page gives the credit that LICENSING.md asks for', async ({ page }) => {
  await page.goto('/#/sources')
  const text = await page.locator('main').innerText(), wanted = readFileSync('docs/LICENSING.md', 'utf8')
  const plain = (s: string) => s.replace(/[“”"]/g, '').replace(/\s+/g, ' ')
  const [first, second] = wanted.split('\n').filter(line => line.startsWith('> ')).map(line => plain(line.slice(2)))
  expect(first).toContain('zenodo.4362584')
  expect(plain(text)).toContain(first!.split(', CC BY')[0]!)
  expect(plain(text)).toContain(second!.split(', CC BY')[0]!)
  for (const word of ['CC BY 4.0', 'converted, centred and simplified', 'cropped and resized', 'Archivo', 'Literata']) expect(text).toContain(word)
  const licences = await page.request.get('/licences/software.txt')
  expect(await licences.text()).toContain('SIL OPEN FONT LICENSE')
})

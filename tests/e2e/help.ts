import { readFileSync } from 'node:fs'
import { expect, type Page } from '@playwright/test'

type Entry = { id: string; label: string; status: string }
export const structures: Entry[] = JSON.parse(readFileSync('data/structures.json', 'utf8')).structures
export const available = structures.filter(s => s.status === 'available')
export const missing = structures.filter(s => s.status !== 'available')

export const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true })
export const about = (page: Page) => page.locator('[data-area="about"]')

export type Dots = Record<string, [number, number]>
const readDots = (page: Page) => page.evaluate(() => {
  const layer = document.querySelector('[data-labels]')
  const dots: Record<string, [number, number]> = {}
  layer?.querySelectorAll('circle[data-dot]').forEach(c => { dots[c.getAttribute('data-dot')!] = [Number(c.getAttribute('cx')), Number(c.getAttribute('cy'))] })
  return { serial: Number(layer?.getAttribute('data-serial') ?? 0), dots, busy: !!document.querySelector('.loading') }
})

/** Waits until the picture and the label points have stopped changing. */
export async function settled(page: Page): Promise<Dots> {
  let last = '', dots: Dots = {}
  await expect.poll(async () => {
    const now = await readDots(page)
    const text = JSON.stringify(now), same = text === last && now.serial > 0 && !now.busy
    last = text
    dots = now.dots
    return same
  }, { intervals: [350], timeout: 20_000 }).toBe(true)
  return dots
}

export async function open(page: Page): Promise<Dots> {
  await page.goto('/')
  return settled(page)
}

const SPOT = { x: 480, y: 150, width: 620, height: 480 }
export const picture = async (page: Page) => (await page.screenshot({ clip: SPOT })).toString('base64')

/** Share of pixels, 0 to 1, that clearly differ between two pictures of the model. */
export const changed = (page: Page, a: string, b: string) => page.evaluate(async pair => {
  const [one, two] = await Promise.all(pair.map(async data => {
    const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())
    const pen = new OffscreenCanvas(image.width, image.height).getContext('2d')!
    pen.drawImage(image, 0, 0)
    return pen.getImageData(0, 0, image.width, image.height).data
  }))
  let n = 0
  for (let i = 0; i < one!.length; i += 4) {
    if (Math.abs(one![i]! - two![i]!) + Math.abs(one![i + 1]! - two![i + 1]!) + Math.abs(one![i + 2]! - two![i + 2]!) > 30) n++
  }
  return n / (one!.length / 4)
}, [a, b])

export const moved = (a: Dots, b: Dots) =>
  Math.max(0, ...Object.keys(a).filter(id => b[id]).map(id => Math.hypot(a[id]![0] - b[id]![0], a[id]![1] - b[id]![1])))

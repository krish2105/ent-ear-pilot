import { expect, it } from 'vitest'
import { placeLabels, type Anchor } from '../../src/explorer/layout'

const column = { left: 300, right: 1200, top: 60, bottom: 640, rightTop: 90, rightBottom: 760 }
const make = (n: number, seed: number): Anchor[] => {
  let s = seed
  const next = () => (s = (s * 16807) % 2147483647) / 2147483647
  return Array.from({ length: n }, (_, i) => ({ id: `s${i}`, x: 320 + next() * 860, y: next() * 850, height: next() > 0.7 ? 40 : 22 }))
}

it('never overlaps labels or leaves the free area, for 500 random layouts', () => {
  for (let seed = 1; seed <= 500; seed++) {
    const anchors = make(13, seed)
    const placed = placeLabels(anchors, column)
    expect(placed.length).toBe(13)
    for (const side of ['left', 'right'] as const) {
      const [top, bottom] = side === 'left' ? [column.top, column.bottom] : [column.rightTop, column.rightBottom]
      const list = placed.filter(p => p.side === side).map(p => ({ ...p, h: anchors.find(a => a.id === p.id)!.height }))
      list.forEach((p, i) => {
        expect(p.y - p.h / 2).toBeGreaterThanOrEqual(top - 0.01)
        expect(p.y + p.h / 2).toBeLessThanOrEqual(bottom + 0.01)
        const next = list[i + 1]
        if (next) expect(next.y - next.h / 2).toBeGreaterThanOrEqual(p.y + p.h / 2)
      })
    }
  }
})

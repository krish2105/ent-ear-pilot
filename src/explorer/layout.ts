// Places labels in two columns beside the model, without overlaps. No 3D code here.
export type Anchor = { id: string; x: number; y: number; height: number }
export type Column = { left: number; right: number; top: number; bottom: number; rightTop: number; rightBottom: number }
export type Placed = { id: string; side: 'left' | 'right'; y: number }
const GAP = 8

function spread(items: Anchor[], top: number, bottom: number): number[] {
  const y: number[] = []
  let edge = top
  for (const item of items) {
    const at = Math.max(item.y, edge + item.height / 2)
    y.push(at)
    edge = at + item.height / 2 + GAP
  }
  edge = bottom
  for (let i = items.length - 1; i >= 0; i--) {      // push back up what ran past the end
    y[i] = Math.min(y[i]!, edge - items[i]!.height / 2)
    edge = y[i]! - items[i]!.height / 2 - GAP
  }
  return y
}

const room = (items: Anchor[]) => items.reduce((sum, i) => sum + i.height + GAP, 0)

export function placeLabels(anchors: Anchor[], c: Column): Placed[] {
  const middle = (c.left + c.right) / 2
  const order = [...anchors].sort((a, b) => a.x - b.x)
  const left = order.filter(a => a.x < middle)
  const right = order.filter(a => a.x >= middle)
  // Balance the columns when one of them is too full.
  while (room(left) > c.bottom - c.top && room(right) < c.rightBottom - c.rightTop) right.unshift(left.pop()!)
  while (room(right) > c.rightBottom - c.rightTop && room(left) < c.bottom - c.top) left.push(right.shift()!)
  const byHeight = (a: Anchor, b: Anchor) => a.y - b.y
  left.sort(byHeight)
  right.sort(byHeight)
  const yl = spread(left, c.top, c.bottom), yr = spread(right, c.rightTop, c.rightBottom)
  return [
    ...left.map((a, i) => ({ id: a.id, side: 'left' as const, y: yl[i]! })),
    ...right.map((a, i) => ({ id: a.id, side: 'right' as const, y: yr[i]! })),
  ]
}

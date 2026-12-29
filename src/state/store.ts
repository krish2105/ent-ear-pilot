// One store. The model, the list, the search and the labels all call select().
import { create } from 'zustand'
import { available, byId, HIDDEN_AT_START } from '../registry'

export type Axis = 'x' | 'y' | 'z'
export type Look = 'specimen' | 'study'
export type Theme = 'dark' | 'light'
export type Panel = 'cut' | 'views' | null
export type Point = [number, number, number]
export type Clip = { on: boolean; at: number; flip: boolean }
export type Bounds = { min: Point; max: Point }
export type CameraMove = { kind: 'view'; view: number } | { kind: 'focus'; id: string } | { kind: 'start' }

const startVisible = () => Object.fromEntries(available.map(s => [s.id, !HIDDEN_AT_START.includes(s.id)]))
const noClip = (): Record<Axis, Clip> => ({
  x: { on: false, at: 0, flip: false }, y: { on: false, at: 0, flip: false }, z: { on: false, at: 0, flip: false },
})
const start = () => ({
  selected: null as string | null,
  visible: startVisible() as Record<string, boolean>,
  ghost: {} as Record<string, boolean>,
  beforeIsolate: null as Record<string, boolean> | null,
  clip: noClip(),
  exploded: false,
  measuring: false,
  points: [] as Point[],
  labels: true,
  panel: null as Panel,
})

export type State = ReturnType<typeof start> & {
  theme: Theme
  look: Look
  classroom: boolean
  loaded: Record<string, boolean>
  failed: Record<string, boolean>
  bounds: Bounds
  move: { request: CameraMove; serial: number }
  select: (id: string | null) => void
  toggleVisible: (id: string) => void
  toggleGhost: (id: string) => void
  toggleIsolate: (id: string) => void
  goTo: (request: CameraMove) => void
  setClip: (axis: Axis, change: Partial<Clip>) => void
  setExploded: (on: boolean) => void
  setMeasuring: (on: boolean) => void
  addPoint: (point: Point) => void
  setClassroom: (on: boolean) => void
  step: (by: 1 | -1) => void
  reset: () => void
}

export const hasModel = (id: string | null): id is string => !!id && byId[id]?.status === 'available'

export const useEar = create<State>()((set, get) => ({
  ...start(),
  theme: 'dark',
  look: 'specimen',
  classroom: false,
  loaded: {},
  failed: {},
  bounds: { min: [-12, -12, -12], max: [12, 12, 12] },
  move: { request: { kind: 'start' }, serial: 0 },

  select: id => {
    if (id !== null && !byId[id]) return
    if (!hasModel(id)) return set({ selected: id })
    const { visible, beforeIsolate } = get()
    // A selected structure is always on screen. While isolating, isolation follows the selection.
    if (beforeIsolate) {
      set({ selected: id, visible: Object.fromEntries(available.map(s => [s.id, s.id === id])) })
    } else {
      set({ selected: id, visible: visible[id] ? visible : { ...visible, [id]: true } })
    }
  },
  toggleVisible: id => {
    if (!hasModel(id)) return
    const { visible, selected } = get()
    const show = !visible[id]
    set({
      visible: { ...visible, [id]: show }, beforeIsolate: null,
      selected: !show && selected === id ? null : selected,
    })
  },
  toggleGhost: id => hasModel(id) && set(s => ({ ghost: { ...s.ghost, [id]: !s.ghost[id] } })),
  toggleIsolate: id => {
    if (!hasModel(id)) return
    const { visible, beforeIsolate } = get()
    if (beforeIsolate) set({ visible: { ...beforeIsolate, [id]: true }, beforeIsolate: null })
    else set({ beforeIsolate: visible, selected: id, visible: Object.fromEntries(available.map(s => [s.id, s.id === id])) })
  },
  goTo: request => set(s => ({ move: { request, serial: s.move.serial + 1 } })),
  setClip: (axis, change) => set(s => ({ clip: { ...s.clip, [axis]: { ...s.clip[axis], ...change } } })),
  // Distances mean nothing once parts are moved, so the two never run together.
  setExploded: on => set(on ? { exploded: true, measuring: false, points: [] } : { exploded: false }),
  setMeasuring: on => set(on ? { measuring: true, points: [], exploded: false } : { measuring: false, points: [] }),
  addPoint: point => set(s => ({ points: s.points.length >= 2 ? [point] : [...s.points, point] })),
  setClassroom: on => {
    set({ classroom: on, panel: null, measuring: false, points: [] })
    if (on && !hasModel(get().selected)) get().step(1)
  },
  step: by => {
    const at = available.findIndex(s => s.id === get().selected)
    const next = available[at < 0 ? 0 : (at + by + available.length) % available.length]!
    get().select(next.id)
    get().goTo({ kind: 'focus', id: next.id })
  },
  reset: () => {
    set(start())
    get().goTo({ kind: 'start' })
  },
}))

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

// One store. The model, the list, the search and the labels all call select().
import { create } from 'zustand'
import { available, byId, HIDDEN_AT_START, lessonById, type Step } from '../registry'

export type Axis = 'x' | 'y' | 'z'
export type Look = 'specimen' | 'study'
export type Theme = 'dark' | 'light'
export type Panel = 'cut' | 'views' | null
export type Point = [number, number, number]
export type Clip = { on: boolean; at: number; flip: boolean }
export type Bounds = { min: Point; max: Point }
export type CameraMove = { kind: 'view'; view: number } | { kind: 'focus'; id: string } | { kind: 'group'; ids: string[] } | { kind: 'start' }

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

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
  context: [] as string[],          // in a lesson: drawn faintly, only to show where things lie
  moving: false,
})

const noQuiz = () => ({
  quiz: false,
  tags: null as Record<string, string> | null,           // in a quiz: the only labels shown, so that no name is given away
  answerWith: null as ((id: string) => void) | null,     // in a quiz: a picked part is an answer, not a selection
  again: null as (() => void) | null,                    // in a quiz: puts the question back on the stage
})
/** What a quiz question shows. `clear` stands out from the faint rest, `also` adds to the usual parts. */
type Scene = { clear?: string[]; also?: string[]; selected?: string | null; tags: Record<string, string>; answerWith?: (id: string) => void }

export type State = ReturnType<typeof start> & ReturnType<typeof noQuiz> & {
  theme: Theme
  look: Look
  classroom: boolean
  learning: boolean                 // the lessons are open
  lesson: string | null
  at: number                        // step of the lesson, from 0
  pitch: number                     // 0 low, 1 high. Drives the drawing only.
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
  setLearning: (on: boolean) => void
  openLesson: (id: string | null) => void
  toStep: (at: number) => void
  setMoving: (on: boolean) => void
  setQuiz: (on: boolean) => void
  present: (scene: Scene) => void
  reset: () => void
}

export const hasModel = (id: string | null): id is string => !!id && byId[id]?.status === 'available'

export const stepOf = (s: Pick<State, 'lesson' | 'at'>): Step | null => (s.lesson && lessonById[s.lesson]?.steps[s.at]) || null

/** What the model shows for a step: its own structures clearly, the usual ones faintly around them. */
function sceneOf(step: Pick<Step, 'structures' | 'see_through'>) {
  const usual = startVisible()
  const context = available.map(a => a.id).filter(id => usual[id] && !step.structures.includes(id))
  return {
    context,
    visible: Object.fromEntries(available.map(a => [a.id, step.structures.includes(a.id) || context.includes(a.id)])),
    ghost: Object.fromEntries([...context, ...step.see_through ?? []].map(id => [id, true])),
  }
}

export const useEar = create<State>()((set, get) => ({
  ...start(),
  ...noQuiz(),
  theme: 'dark',
  look: 'specimen',
  classroom: false,
  learning: false,
  lesson: null,
  at: 0,
  pitch: 0.5,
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
  setExploded: on => set(on ? { exploded: true, measuring: false, points: [], moving: false } : { exploded: false }),
  setMeasuring: on => set(on ? { measuring: true, points: [], exploded: false, moving: false } : { measuring: false, points: [] }),
  addPoint: point => set(s => ({ points: s.points.length >= 2 ? [point] : [...s.points, point] })),
  setClassroom: on => {
    if (get().learning || get().quiz) get().setLearning(false)
    set({ classroom: on, panel: null, measuring: false, points: [] })
    if (on && !hasModel(get().selected)) get().step(1)
  },
  step: by => {
    const at = available.findIndex(s => s.id === get().selected)
    const next = available[at < 0 ? 0 : (at + by + available.length) % available.length]!
    get().select(next.id)
    get().goTo({ kind: 'focus', id: next.id })
  },
  setLearning: on => {
    set({ ...start(), ...noQuiz(), learning: on, lesson: null, at: 0, classroom: false })
    get().goTo({ kind: 'start' })
  },
  openLesson: id => {
    if (id && lessonById[id]) {
      set({ ...noQuiz(), lesson: id, learning: true, classroom: false, moving: false })
      return get().toStep(0)
    }
    set({ ...start(), lesson: null, at: 0 })
    get().goTo({ kind: 'start' })
  },
  // The page asks the camera to move once the panels of the new step are in place.
  toStep: at => {
    const step = stepOf({ lesson: get().lesson, at })
    if (step) set({ ...start(), ...sceneOf(step), labels: get().labels, moving: get().moving, at })
  },
  setMoving: on => set(on ? { moving: true, exploded: false, measuring: false, points: [] } : { moving: false }),
  setQuiz: on => {
    set({ ...start(), ...noQuiz(), quiz: on, learning: false, lesson: null, at: 0, classroom: false })
    get().goTo({ kind: 'start' })
  },
  present: ({ clear, also = [], selected = null, tags, answerWith }) => {
    const base = start()
    set({
      ...base, visible: { ...base.visible, ...Object.fromEntries(also.map(id => [id, true])) },
      ...clear && sceneOf({ structures: clear }), selected, tags, answerWith: answerWith ?? (() => {}),
    })
    get().goTo(clear ? { kind: 'group', ids: clear } : { kind: 'start' })
  },
  reset: () => {
    const { again } = get()
    if (again) return again()
    const { lesson, at } = get(), step = stepOf({ lesson, at })
    if (step) {
      set({ moving: false })
      get().toStep(at)
      return get().goTo({ kind: 'group', ids: step.structures })
    }
    set(start())
    get().goTo({ kind: 'start' })
  },
}))

export const distance = (a: Point, b: Point) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

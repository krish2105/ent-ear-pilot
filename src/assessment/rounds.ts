// Rounds, answers and scores. No drawing here, so it can be tested on its own.
import { create } from 'zustand'
import { z } from 'zod'
import { byId, HIDDEN_AT_START, questions, spottable } from '../registry'

export const MODES = {
  name: 'Name this structure', find: 'Find the structure', disease: 'Diseases', basics: 'Anatomy and hearing',
} as const
export type Mode = keyof typeof MODES
export const isSpotter = (mode: Mode) => mode === 'name' || mode === 'find'

/** One question. `right` is the id of the one right option. */
export type Ask = { key: string; options: { id: string; text: string }[]; right: string }
export type Round = { mode: Mode; asks: Ask[]; answers: string[] }

export const LENGTH = 10
/** On the stage while a structure must be found: the usual parts, the canal and the artery. The bone and the dura would hide the rest. */
export const FIND_SCENE = ['external_auditory_canal', 'carotid_artery']
const findable = spottable.filter(s => !HIDDEN_AT_START.includes(s.id) || FIND_SCENE.includes(s.id))

function shuffle<T>(list: readonly T[], random: () => number): T[] {
  const out = [...list]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j]!, out[i]!]
  }
  return out
}

export function makeRound(mode: Mode, random: () => number = Math.random): Round {
  const mixed = <T,>(list: readonly T[]) => shuffle(list, random)
  let asks: Ask[]
  if (mode === 'name') {
    asks = mixed(spottable).map(s => ({
      key: s.id, right: s.id,
      options: mixed([s, ...mixed(spottable.filter(o => o.id !== s.id)).slice(0, 3)]).map(o => ({ id: o.id, text: o.label })),
    }))
  } else if (mode === 'find') {
    asks = mixed(findable).map(s => ({ key: s.id, right: s.id, options: mixed(findable).map((o, i) => ({ id: o.id, text: String.fromCharCode(65 + i) })) }))
  } else {
    asks = mixed(questions.filter(q => q.topic === mode)).map(q => ({
      key: q.id, right: String(q.answer), options: mixed(q.options.map((text, i) => ({ id: String(i), text }))),
    }))
  }
  return { mode, asks: asks.slice(0, LENGTH), answers: [] }
}

export const score = (r: Round) => r.answers.filter((a, i) => a === r.asks[i]!.right).length
export const promptOf = (mode: Mode, ask: Ask) => mode === 'name' ? 'What is this structure?'
  : mode === 'find' ? `Find this: ${byId[ask.key]!.label}` : questions.find(q => q.id === ask.key)!.question

const KEY = 'quiz-results'
const result = z.object({ mode: z.enum(['name', 'find', 'disease', 'basics']), right: z.number(), of: z.number(), when: z.string() })
export type Result = z.infer<typeof result>
function saved(): Result[] {
  try { return z.array(result).parse(JSON.parse(localStorage.getItem(KEY) ?? '[]')) } catch { return [] }
}
/** A browser may refuse to store anything. The quiz still works then. */
function store(list: Result[]) {
  try { if (list.length) localStorage.setItem(KEY, JSON.stringify(list)); else localStorage.removeItem(KEY) } catch { /* kept until the page closes */ }
}

type Quiz = {
  round: Round | null
  at: number
  done: boolean
  results: Result[]
  begin: (mode: Mode) => void
  answer: (id: string) => void
  next: () => void
  drop: () => void
  leave: () => void
  clear: () => void
}

export const useQuiz = create<Quiz>()((set, get) => {
  const finish = (round: Round) => {
    if (!round.asks.length) return set({ round, done: true })
    const results = [{ mode: round.mode, right: score(round), of: round.asks.length, when: new Date().toISOString() }, ...get().results].slice(0, 20)
    store(results)
    set({ round, done: true, results })
  }
  return {
    round: null, at: 0, done: false, results: saved(),
    begin: mode => set({ round: makeRound(mode), at: 0, done: false }),
    // The first answer counts. A second one is ignored.
    answer: id => {
      const { round, at, done } = get()
      if (!round || done || round.answers.length !== at || !round.asks[at]!.options.some(o => o.id === id)) return
      set({ round: { ...round, answers: [...round.answers, id] } })
    },
    next: () => {
      const { round, at, done } = get()
      if (!round || done || round.answers.length <= at) return
      if (at + 1 < round.asks.length) set({ at: at + 1 })
      else finish(round)
    },
    // A question whose model could not be loaded is taken out and does not count.
    drop: () => {
      const { round, at, done } = get()
      if (!round || done || round.answers.length > at) return
      const left = { ...round, asks: round.asks.filter((_, i) => i !== at) }
      if (at < left.asks.length) set({ round: left })
      else finish(left)
    },
    leave: () => set({ round: null, at: 0, done: false }),
    clear: () => { store([]); set({ results: [] }) },
  }
})

import { beforeEach, describe, expect, test, vi } from 'vitest'

const kept = new Map<string, string>()
vi.stubGlobal('localStorage', {
  getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => { kept.set(k, v) }, removeItem: (k: string) => { kept.delete(k) },
})
const { isSpotter, LENGTH, makeRound, MODES, score, useQuiz } = await import('../../src/assessment/rounds')
const { available, byId, lessonById, missing, photoById, questions, sourceById, spottable } = await import('../../src/registry')
type Mode = keyof typeof MODES
const modes = Object.keys(MODES) as Mode[]

/** The same numbers every time, so a failure can be repeated. */
function dice(seed: number) {
  return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2 ** 32 }
}
const quiz = () => useQuiz.getState()
const play = (mode: Mode, choose: (i: number) => boolean) => {
  quiz().begin(mode)
  const count = quiz().round!.asks.length
  for (let i = 0; i < count; i++) {
    const ask = quiz().round!.asks[quiz().at]!
    quiz().answer(choose(i) ? ask.right : ask.options.find(o => o.id !== ask.right)!.id)
    quiz().next()
  }
  return count
}
beforeEach(() => { quiz().leave(); quiz().clear() })

describe('spotters', () => {
  test('never ask for or offer a structure without a model, or with a name in doubt', () => {
    const allowed = new Set(spottable.map(s => s.id)), asked = new Set<string>()
    for (let seed = 1; seed <= 500; seed++) for (const mode of modes.filter(isSpotter)) {
      for (const ask of makeRound(mode, dice(seed)).asks) {
        asked.add(ask.right)
        for (const id of [ask.right, ...ask.options.map(o => o.id)]) {
          expect(byId[id]!.status).toBe('available')
          expect(allowed.has(id), id).toBe(true)
        }
      }
    }
    expect([...asked].sort()).toEqual([...allowed].sort())            // and each allowed one does come up
    for (const id of ['scala_vestibuli', 'dura', 'cochlear_nerve', ...missing.map(s => s.id)]) expect(asked.has(id), id).toBe(false)
    expect(spottable.length).toBe(available.length - 3)
  })
  test('the answer is among the options once, and nothing is asked twice in a round', () => {
    for (let seed = 1; seed <= 200; seed++) for (const mode of modes) {
      const { asks } = makeRound(mode, dice(seed))
      expect(asks.length).toBeGreaterThan(0)
      expect(asks.length).toBeLessThanOrEqual(LENGTH)
      expect(new Set(asks.map(a => a.key)).size).toBe(asks.length)
      for (const a of asks) {
        expect(a.options.filter(o => o.id === a.right).length).toBe(1)
        expect(new Set(a.options.map(o => o.text)).size).toBe(a.options.length)
      }
    }
  })
  test('the right answer is not always in the same place', () => {
    for (const mode of modes) {
      const places = new Set<number>()
      for (let seed = 1; seed <= 100; seed++) for (const a of makeRound(mode, dice(seed)).asks) places.add(a.options.findIndex(o => o.id === a.right))
      expect(places.size, mode).toBeGreaterThanOrEqual(4)
    }
  })
})

describe('scoring', () => {
  test.each(modes)('%s: all right, all wrong, and some of each', mode => {
    const count = play(mode, () => true)
    expect(quiz().done).toBe(true)
    expect(score(quiz().round!)).toBe(count)
    play(mode, () => false)
    expect(score(quiz().round!)).toBe(0)
    play(mode, i => i % 3 === 0)
    expect(score(quiz().round!)).toBe(Math.ceil(count / 3))
    expect(quiz().results.map(r => r.right)).toEqual([Math.ceil(count / 3), 0, count])
    expect(quiz().results.every(r => r.of === count && r.mode === mode)).toBe(true)
  })
  test('only the first answer counts, and no question can be skipped', () => {
    quiz().begin('disease')
    const ask = quiz().round!.asks[0]!
    quiz().next()
    expect(quiz().at).toBe(0)
    quiz().answer('not an option')
    expect(quiz().round!.answers).toEqual([])
    quiz().answer(ask.options.find(o => o.id !== ask.right)!.id)
    quiz().answer(ask.right)
    expect(score(quiz().round!)).toBe(0)
  })
  test('a question whose model is missing is taken out of the count', () => {
    quiz().begin('name')
    const count = quiz().round!.asks.length
    quiz().drop()
    expect(quiz().round!.asks.length).toBe(count - 1)
    for (let i = 0; i < count - 1; i++) quiz().drop()
    expect(quiz().done).toBe(true)
    expect(quiz().results).toEqual([])                                // an empty round is no result
  })
  test('results are kept in the browser, and Clear removes them', () => {
    play('basics', () => true)
    expect(JSON.parse(kept.get('quiz-results')!)).toHaveLength(1)
    expect(Object.keys(JSON.parse(kept.get('quiz-results')!)[0]).sort()).toEqual(['mode', 'of', 'right', 'when'])      // nothing personal
    quiz().clear()
    expect(kept.has('quiz-results')).toBe(false)
    expect(quiz().results).toEqual([])
  })
})

test('each MCQ has four different options, one marked answer, an explanation, a source, a code and a draft status', () => {
  expect(questions.length).toBe(31)
  expect(new Set(questions.map(q => q.id)).size).toBe(31)
  expect(new Set(questions.map(q => `${q.question}${q.photo ?? ''}`)).size).toBe(31)
  for (const q of questions) {
    expect(new Set(q.options).size, q.id).toBe(4)
    expect(q.options[q.answer], q.id).toBeTruthy()
    expect(q.explanation.length, q.id).toBeGreaterThan(20)
    for (const id of q.source_ids) expect(sourceById[id]?.url, q.id).toMatch(/^https:/)
    for (const code of q.nmc_codes) expect(code, q.id).toMatch(/^(EN|AN|PY)\d+\.\d+$/)
    expect(q.review_status, q.id).toBe('draft_needs_faculty_review')
    expect([q.question, q.explanation, ...q.options].join(' '), q.id).not.toMatch(/\d\s*(mg|ml|mcg|%|drops|tablets?)\b|daily|you should/i)
  }
})

test('each disease question rests on the sources of the lesson step it points to', () => {
  const diseases = questions.filter(q => q.topic === 'disease')
  for (const q of diseases) {
    const lesson = lessonById[q.lesson!.id]!, step = lesson.steps[q.lesson!.step - 1]!
    expect(lesson.group, q.id).toBe('disease')
    expect(q.source_ids.some(id => step.source_ids.includes(id)), q.id).toBe(true)
    expect(lesson.nmc_codes, q.id).toEqual(expect.arrayContaining(q.nmc_codes))
    if (q.photo) expect(step.photos, q.id).toContain(photoById[q.photo]!.id)
  }
  expect(new Set(diseases.map(q => q.lesson!.id)).size).toBe(10)      // every disease lesson is asked about
})

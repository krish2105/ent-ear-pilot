import { beforeEach, describe, expect, it } from 'vitest'
import { available, explanations, HIDDEN_AT_START, missing, structures, whyMissing } from '../../src/registry'
import { distance, useEar } from '../../src/state/store'

const ear = () => useEar.getState()
const shown = () => Object.entries(ear().visible).filter(([, on]) => on).map(([id]) => id)
beforeEach(() => ear().reset())

describe('registry', () => {
  it('gives every structure either a model with text, or a reason', () => {
    expect(available.length + missing.length).toBe(structures.length)
    for (const s of available) expect(explanations[s.id]!.text).not.toBe('')
    for (const s of missing) expect(whyMissing(s)).not.toBe('')
  })
  it('has no text that claims approval', () => {
    for (const e of Object.values(explanations)) expect(e.review_status).toBe('draft_needs_faculty_review')
  })
})

describe('selection', () => {
  it('shows a hidden structure when it is selected', () => {
    ear().select('dura')
    expect(ear().selected).toBe('dura')
    expect(shown()).toContain('dura')
  })
  it('accepts a structure without a model, but never shows one', () => {
    const before = shown()
    ear().select('stapedius')
    expect(ear().selected).toBe('stapedius')
    expect(shown()).toEqual(before)
    ear().toggleIsolate('stapedius')
    ear().toggleGhost('stapedius')
    expect(shown()).toEqual(before)
    expect(ear().ghost).toEqual({})
  })
  it('ignores an unknown ID', () => {
    ear().select('incus')
    ear().select('nonsense')
    expect(ear().selected).toBe('incus')
  })
  it('clears the selection when the selected structure is hidden', () => {
    ear().select('incus')
    ear().toggleVisible('incus')
    expect(ear().selected).toBeNull()
  })
})

describe('isolate', () => {
  it('shows one structure and then brings the others back', () => {
    const before = shown()
    ear().toggleIsolate('stapes')
    expect(shown()).toEqual(['stapes'])
    ear().toggleIsolate('stapes')
    expect(shown()).toEqual(before)
  })
  it('follows the selection', () => {
    ear().toggleIsolate('stapes')
    ear().select('incus')
    expect(shown()).toEqual(['incus'])
  })
})

describe('tools', () => {
  it('never measures in the exploded view', () => {
    ear().setExploded(true)
    ear().setMeasuring(true)
    expect([ear().exploded, ear().measuring]).toEqual([false, true])
    ear().addPoint([0, 0, 0])
    ear().setExploded(true)
    expect([ear().measuring, ear().points]).toEqual([false, []])
  })
  it('measures between two points and starts again with the third', () => {
    ear().setMeasuring(true)
    ear().addPoint([0, 0, 0])
    ear().addPoint([3, 4, 0])
    expect(distance(ear().points[0]!, ear().points[1]!)).toBe(5)
    ear().addPoint([1, 1, 1])
    expect(ear().points).toEqual([[1, 1, 1]])
  })
  it('reset brings the first view back and keeps look and theme', () => {
    useEar.setState({ look: 'study', theme: 'light' })
    ear().select('dura'); ear().toggleGhost('dura'); ear().setClip('x', { on: true }); ear().setExploded(true)
    ear().reset()
    expect(shown().filter(id => HIDDEN_AT_START.includes(id))).toEqual([])
    expect([ear().selected, ear().exploded, ear().clip.x.on, ear().ghost]).toEqual([null, false, false, {}])
    expect([ear().look, ear().theme]).toEqual(['study', 'light'])
    useEar.setState({ look: 'specimen', theme: 'dark' })
  })
  it('steps through every available structure in classroom mode', () => {
    ear().setClassroom(true)
    const seen = available.map(() => { const id = ear().selected; ear().step(1); return id })
    expect(new Set(seen).size).toBe(available.length)
    ear().setClassroom(false)
  })
})

import { existsSync, readFileSync } from 'node:fs'
import { describe, expect, test } from 'vitest'
import { lessons, photos, sourceById } from '../../src/registry'

const steps = lessons.flatMap(l => l.steps.map(s => ({ lesson: l, ...s, at: `${l.id} ${s.title}` })))

describe('lessons', () => {
  test('each has an objective, NMC codes, further reading and a draft status', () => {
    for (const l of lessons) {
      expect(l.objective.length, l.id).toBeGreaterThan(20)
      for (const code of l.nmc_codes) expect(code, l.id).toMatch(/^(EN|AN|PY)\d+\.\d+$/)
      expect(l.further_reading, l.id).toMatch(/^Dhingra, 9th edition, Chapters? \d+( and \d+)?$/)
      expect(l.review_status, l.id).toBe('draft_needs_faculty_review')
    }
  })
  test('each step names at least one source with a link', () => {
    for (const s of steps) for (const id of s.source_ids) expect(sourceById[id]?.url, s.at).toMatch(/^https:/)
  })
  test('each disease shows a place, a picture of the disease or a nerve course, and management', () => {
    const diseases = lessons.filter(l => l.group === 'disease')
    expect(diseases.length).toBe(10)
    for (const l of diseases) {
      expect(l.steps.at(-1)!.title, l.id).toBe('Principles of management')
      if (l.title !== 'Facial nerve palsy') expect(l.steps.some(s => s.photos) && l.steps.some(s => s.drawing), l.id).toBe(true)
    }
  })
  test('no dose and no order to a patient', () => {
    for (const s of steps) {
      expect(s.text, s.at).not.toMatch(/\d\s*(mg|ml|mcg|g\/|%|units|drops|tablets?)\b|times (a|per) day|daily|you should|your doctor/i)
    }
  })
  test('text stays short enough to read in class', () => {
    for (const s of steps) expect(s.text.split(/\s+/).length, s.at).toBeLessThanOrEqual(55)
  })
})

test('each photograph is on disk, credited, under an open licence, and used', () => {
  const used = new Set(steps.flatMap(s => s.photos ?? []))
  const licensing = readFileSync('docs/LICENSING.md', 'utf8')
  for (const p of photos) {
    expect(existsSync(`public/photos/${p.file}`), p.id).toBe(true)
    expect(p.licence, p.id).toMatch(/^CC BY(-SA)? \d\.0$/)
    expect(p.page, p.id).toMatch(/^https:\/\/(commons\.wikimedia\.org|doi\.org)\//)
    expect(used.has(p.id), p.id).toBe(true)
    expect(licensing, p.id).toContain(p.page)
  }
})

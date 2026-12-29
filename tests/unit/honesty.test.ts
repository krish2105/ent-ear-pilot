import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { explanations, lessons, photos, questions } from '../../src/registry'

const licensing = readFileSync('docs/LICENSING.md', 'utf8')

test('each photograph is credited the same in the app and in LICENSING.md', () => {
  const rows = licensing.split('\n').filter(line => /^\| `\w+\.jpg`/.test(line))
  expect(rows.length).toBe(photos.length)
  for (const p of photos) {
    expect(rows, p.id).toContain(`| \`${p.file}\` | [${p.title}](${p.page}) | ${p.author} | [${p.licence}](${p.licence_url}) |`)
  }
})

test('nothing is marked as reviewed, because nobody has reviewed it', () => {
  for (const x of [...Object.values(explanations), ...lessons, ...questions]) expect(x.review_status).toBe('draft_needs_faculty_review')
})

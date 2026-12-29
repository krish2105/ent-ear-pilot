// Prints docs/FACULTY_REVIEW_PACKET.md with the pictures and all texts it asks about: demo/out/faculty-review-packet.pdf
import { mkdirSync, readFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const read = p => JSON.parse(readFileSync(p, 'utf8'))
const { explanations } = read('data/explanations.draft.json'), { lessons } = read('data/lessons.draft.json'), { questions } = read('data/questions.draft.json')
const photos = Object.fromEntries(read('data/photos.json').photos.map(p => [p.id, p])), sources = Object.fromEntries(read('data/sources.json').sources.map(s => [s.id, s]))
const names = Object.fromEntries(read('data/structures.json').structures.map(s => [s.id, s.label]))
const safe = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
const line = s => safe(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/`(.+?)`/g, '<code>$1</code>')
const picture = (path, text) => `<figure><img src="data:image/jpeg;base64,${readFileSync(path).toString('base64')}"><figcaption>${text}</figcaption></figure>`
const from = ids => `<p class="from">Sources: ${ids.map(id => `${safe(sources[id].title)} (${safe(sources[id].url)})`).join('; ')}</p>`

let html = '', list = '', table = false
for (const raw of readFileSync('docs/FACULTY_REVIEW_PACKET.md', 'utf8').split('\n')) {
  const item = raw.match(/^(\d+\.|-) (.*)/), kind = item ? (item[1] === '-' ? 'ul' : 'ol') : ''
  if (list && list !== kind) { html += `</${list}>`; list = '' }
  if (table && !raw.startsWith('|')) { html += '</table>'; table = false }
  if (raw.startsWith('## Decision')) html += '<!--texts-->'
  if (/^#+ /.test(raw)) { const n = raw.indexOf(' '); html += `<h${n}>${line(raw.slice(n + 1))}</h${n}>`; if (/^## A\./.test(raw)) html += '<!--pictures-->' }
  else if (raw.startsWith('|')) {
    if (/^\|[-|]+\|$/.test(raw)) continue
    const tag = table ? 'td' : 'th'
    html += `${table ? '' : '<table>'}<tr>${raw.slice(1, -1).split('|').map(c => `<${tag}>${line(c.trim())}</${tag}>`).join('')}</tr>`
    table = true
  } else if (item) { if (!list) { html += `<${kind}>`; list = kind } html += `<li>${line(item[2].replace('[ ]', '\u2610'))}</li>` }
  else if (/^(Name|Designation and department|Date|Signature):/.test(raw)) html += `<p class="fill">${raw}</p>`
  else if (raw.trim()) html += `<p>${line(raw)}</p>`
}
const checks = ['check-scala-vestibuli', 'check-canal', 'check-bone', 'compare-cochlear_nerve', 'check-dura'].map(n => picture(`docs/screenshots/phase1/${n}.jpg`, `<code>${n}.jpg</code>`)).join('')
const texts = `<h2 class="new">Texts for sections B to F</h2><p>Everything here is a draft. Please write corrections next to it.</p>
  <h3>Structures</h3>${Object.entries(explanations).map(([id, e]) => `<div class="keep"><h4>${safe(names[id])}</h4><p>${safe(e.text)}${e.model_note ? ` <i>${safe(e.model_note)}</i>` : ''}</p>${from(e.source_ids)}</div>`).join('')}
  ${lessons.map(l => `<h3>Lesson: ${safe(l.title)} (${l.nmc_codes.join(', ')})</h3>${l.steps.map((s, i) => `<div class="keep"><h4>${i + 1}. ${safe(s.title)}</h4><p>${safe(s.text)}</p>
    ${(s.photos ?? []).map(id => picture(`public/photos/${photos[id].file}`, `${safe(photos[id].title)}. ${safe(photos[id].author)}, ${photos[id].licence}, cropped and resized`)).join('')}${s.drawing ? '<p><i>The app shows a drawing here.</i></p>' : ''}${from(s.source_ids)}</div>`).join('')}`).join('')}
  <h3>Quiz: explanations</h3>${questions.map(q => `<div class="keep"><h4>${q.id}. ${safe(q.question)}</h4><p><b>${safe(q.options[q.answer])}.</b> ${safe(q.explanation)}</p>${from(q.source_ids)}</div>`).join('')}`
html = html.replace('<!--pictures-->', () => `<div class="pictures">${checks}</div>`).replace('<!--texts-->', () => texts)

mkdirSync('demo/out', { recursive: true })
const browser = await chromium.launch({ channel: 'chrome' }), page = await browser.newPage()
await page.setContent(`<!doctype html><html lang="en"><meta charset="utf-8"><title>Faculty review packet</title><style>
  body{font:10.5pt/1.4 Georgia,serif;color:#111}h1,h2,h3,h4,th{font-family:Helvetica,Arial,sans-serif}h1{font-size:20pt}h2{font-size:14pt;margin-top:20pt}h3{font-size:12pt;margin:16pt 0 4pt}h4{font-size:10.5pt;margin:8pt 0 1pt}
  h2,h3,h4{break-after:avoid}.new{break-before:page}p{margin:2pt 0 5pt}table{border-collapse:collapse;width:100%;font-size:9pt}td,th{border:.6pt solid #888;padding:4pt 5pt;text-align:left;vertical-align:top;min-width:42pt}tr,.keep,figure{break-inside:avoid}
  figure{display:inline-block;margin:4pt 8pt 4pt 0;max-width:47%}img{max-width:100%;max-height:52mm}figcaption,.from{font-size:7.5pt;color:#444;overflow-wrap:anywhere}.fill{margin-top:16pt;border-bottom:.6pt solid #888}</style><body>${html}</body></html>`)
await page.pdf({ path: 'demo/out/faculty-review-packet.pdf', format: 'A4', margin: { top: '16mm', bottom: '16mm', left: '15mm', right: '15mm' }, displayHeaderFooter: true, headerTemplate: '<span></span>',
  footerTemplate: '<div style="font:8px Helvetica;width:100%;text-align:center">Draft, awaiting faculty review. Page <span class="pageNumber"></span> of <span class="totalPages"></span></div>' })
await browser.close()

// Makes the shareable page in demo/out/share: an overview for phones, with the real app beside it as app.html.
// All words come from data/ and docs/. Build first: npm run build. Pictures are kept; delete demo/out/share/img to take them again.
import { spawn } from 'node:child_process'
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = 'demo/out/share', IMG = `${OUT}/img`, read = p => JSON.parse(readFileSync(p, 'utf8'))
const { lessons } = read('data/lessons.draft.json'), { questions } = read('data/questions.draft.json'), { structures } = read('data/structures.json'), { explanations } = read('data/explanations.draft.json')
const photos = Object.fromEntries(read('data/photos.json').photos.map(p => [p.id, p])), { sources } = read('data/sources.json'), sourceOf = Object.fromEntries(sources.map(s => [s.id, s]))
const parts = structures.filter(s => s.status === 'available'), without = structures.filter(s => s.status !== 'available')

async function pictures() {
  mkdirSync(IMG, { recursive: true })
  const server = spawn('npx', ['vite', 'preview', '--port', '4181', '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true })
  const wait = ms => new Promise(done => setTimeout(done, ms)), jpg = path => ({ path, type: 'jpeg', quality: 86 })
  await wait(1500)
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
  const start = async (width, height, scale, theme) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale, reducedMotion: 'reduce' })
    await page.addInitScript(t => localStorage.setItem('theme', t), theme)
    await page.goto('http://127.0.0.1:4181/')
    await page.locator('[data-label="incus"]').waitFor()
    return page
  }
  const bare = page => page.addStyleTag({ content: `.labels,.loading,.explorer::before{display:none!important}
    [data-area]{position:fixed!important;inset:0 auto auto 0!important;width:3px!important;height:3px!important;min-height:0!important;margin:0!important;padding:0!important;overflow:hidden!important;opacity:0}
    [data-area=tools],[data-area=about]{inset:auto auto 0 0!important}` })
  try {
    await Promise.all([
      ...['dark', 'light'].map(async theme => {
        const page = await start(1100, 1000, 1.5, theme)
        await bare(page); await page.evaluate(() => document.querySelector('.tools .bar button:last-child').click())
        await wait(2500); await page.screenshot(jpg(`${IMG}/hero-${theme}.jpg`)); await page.close()
      }),
      (async () => {
        const page = await start(910, 700, 1.4, 'dark')
        await bare(page)
        for (const { id } of parts) {
          await page.evaluate(i => { document.querySelector('.tools .bar button:last-child').click(); document.querySelector(`[data-pick="${i}"]`).click() }, id)
          await page.evaluate(() => document.activeElement?.blur()); await page.keyboard.press('i'); await page.keyboard.press('f'); await wait(1600)
          await page.screenshot({ ...jpg(`${IMG}/part-${id}.jpg`), clip: { x: 169, y: 130, width: 572, height: 440 } })
        }
        await page.close()
      })(),
      (async () => {
        const page = await start(1440, 900, 2, 'light')
        await page.getByRole('button', { name: 'Lessons', exact: true }).click()
        for (const l of lessons.filter(x => x.steps.some(s => s.drawing))) {
          await page.locator('nav').getByRole('button', { name: l.title }).click()
          for (const [i, s] of l.steps.entries()) if (s.drawing) {
            await page.locator('.lessons ol .pick').nth(i).click(); await wait(500)
            await page.locator('.drawing svg').screenshot(jpg(`${IMG}/drawing-${s.drawing}.jpg`))
          }
          await page.getByRole('button', { name: 'All lessons' }).click()
        }
        await page.close()
      })(),
    ])
  } finally { await browser.close(); try { process.kill(-server.pid) } catch { /* it has stopped already */ } }
}

const taken = existsSync(`${IMG}/part-${parts.at(-1).id}.jpg`) && `${OUT}-img`
if (taken) { rmSync(taken, { recursive: true, force: true }); renameSync(IMG, taken) }
rmSync(OUT, { recursive: true, force: true }); mkdirSync(OUT, { recursive: true })
if (taken) renameSync(taken, IMG); else await pictures()

// The app, with the one set of models that it loads.
for (const part of ['assets', 'photos', 'licences']) cpSync(`dist/${part}`, `${OUT}/${part}`, { recursive: true })
mkdirSync(`${OUT}/models`)
for (const f of readdirSync('dist/models').filter(n => /medium\.glb$|manifest/.test(n))) cpSync(`dist/models/${f}`, `${OUT}/models/${f}`)
writeFileSync(`${OUT}/app.html`, readFileSync('dist/index.html', 'utf8'))
cpSync('demo/out/ear-demo.mp4', `${OUT}/ear-demo.mp4`)
cpSync('node_modules/@fontsource-variable/archivo/files/archivo-latin-standard-normal.woff2', `${OUT}/archivo.woff2`)
cpSync('node_modules/@fontsource-variable/literata/files/literata-latin-wght-normal.woff2', `${OUT}/literata.woff2`)

const safe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const link = (url, text) => `<a href="${safe(url)}" target="_blank" rel="noreferrer">${safe(text)}</a>`
const from = ids => `<p class="fine">Source: ${ids.map(id => link(sourceOf[id].url, sourceOf[id].title)).join('; ')}</p>`
const photo = p => `<figure class="${p.shape}"><img src="photos/${p.file}" alt="Photograph: ${safe(p.title)}. ${safe(p.caption)}" loading="lazy"><figcaption><b>${safe(p.title)}</b> ${safe(p.caption)} <span class="fine">Photo: ${link(p.page, p.author)}, ${link(p.licence_url, p.licence)}, ${safe(p.changes)}</span></figcaption></figure>`
const lesson = (l, open) => {
  const first = l.steps.flatMap(s => s.photos ?? []).filter(id => id !== 'normal')[0], drawn = l.steps.find(s => s.drawing)?.drawing
  const thumb = first ? `photos/${photos[first].file}` : drawn ? `img/drawing-${drawn}.jpg` : `img/part-${l.steps[0].structures[0]}.jpg`
  return `<details class="lesson"${open ? ' open' : ''}><summary><img src="${thumb}" alt=""><span><b>${safe(l.title)}</b><span class="fine">${safe(l.objective)}</span></span></summary>
  <ol>${l.steps.map(s => `<li><h3>${safe(s.title)}</h3><p>${safe(s.text)}</p>${s.photos ? `<div class="shots">${s.photos.map(id => photo(photos[id])).join('')}</div>` : ''}${s.drawing ? `<figure class="drawn"><img src="img/drawing-${s.drawing}.jpg" alt="Drawing for: ${safe(s.title)}" loading="lazy"><figcaption class="warn">Schematic, not to scale</figcaption></figure>` : ''}${from(s.source_ids)}</li>`).join('')}</ol>
  <p class="fine">NMC ${l.nmc_codes.join(', ')}. Further reading: ${safe(l.further_reading)}. <span class="warn">Draft, needs faculty review</span></p></details>`
}
const group = name => lessons.filter(l => l.group === name)
const script = readFileSync('docs/DEMO_SCRIPT.md', 'utf8'), section = title => script.split(`## ${title}\n`)[1].split('\n## ')[0]
const answers = section('Questions the dean may ask').split('\n').filter(x => x.startsWith('| ')).slice(1).map(x => x.slice(2, -2).split(' | '))
const open = section('Open medical questions').split('\n').filter(x => /^\d+\. /.test(x)).map(x => x.replace(/^\d+\. /, ''))
const why = s => s.status === 'inside_other_mesh' ? 'Seems to be part of another model. Faculty must confirm.' : s.status === 'separate_specimen' ? 'The model we could use comes from another person.' : 'Not in the scan data. We do not draw it as 3D anatomy.'
const { unit, pipeline, browser: inBrowser, date } = read('demo/tested.json')
const quiz = questions.map(q => ({ q: q.question, o: q.options, a: q.answer, w: q.explanation, p: q.photo && { f: photos[q.photo].file, by: photos[q.photo].author, l: photos[q.photo].licence }, s: q.source_ids.map(id => [sourceOf[id].title, sourceOf[id].url]) }))

const values = {
  diseases: group('disease').map((l, i) => lesson(l, i === 1)).join(''), hearing: group('hearing').map(l => lesson(l)).join(''), anatomy: group('anatomy').map(l => lesson(l)).join(''),
  parts: parts.map(s => `<li><img src="img/part-${s.id}.jpg" alt="Scan of: ${safe(s.label)}" loading="lazy"><h3>${safe(s.label)}</h3><p>${safe(explanations[s.id].text)}</p>${explanations[s.id].model_note ? `<p class="fine">${safe(explanations[s.id].model_note)}</p>` : ''}${from(explanations[s.id].source_ids)}</li>`).join(''),
  without: without.map(s => `<li><b>${safe(s.label)}</b> ${why(s)}</li>`).join(''),
  answers: answers.map(([q, a]) => `<div><dt>${safe(q)}</dt><dd>${safe(a)}</dd></div>`).join(''), open: open.map(x => `<li>${safe(x.replace(/`/g, ''))}</li>`).join(''),
  sources: sources.map(s => `<li>${link(s.url, s.title)} <span class="fine">${safe(s.licence)}. Read so far: ${safe(s.read)}.</span></li>`).join(''),
  nparts: parts.length, nlessons: lessons.length, nsteps: lessons.reduce((n, l) => n + l.steps.length, 0), nquestions: questions.length, date, unit, pipeline, inbrowser: inBrowser,
  quiz: JSON.stringify(quiz).replace(/</g, '\\u003c'),
}
const page = readFileSync('demo/share.html', 'utf8').replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in values)) throw new Error(`No value for ${k}`); return values[k] })
writeFileSync(`${OUT}/index.html`, page)
console.log(`${OUT}/index.html, ${(page.length / 1024).toFixed(0)} KB`)

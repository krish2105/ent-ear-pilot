// Writes comparison sheets to docs/screenshots/phase1.
//   node pipeline/review/render.mjs            all sheets
//   node pipeline/review/render.mjs stapes     sheets whose name contains "stapes"
// Needs Google Chrome, the downloaded source files and the built GLB files.
import { chromium } from '@playwright/test'
import { createReadStream, existsSync, mkdirSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const ROOT = join(import.meta.dirname, '..', '..')
const OUT = join(ROOT, 'docs', 'screenshots', 'phase1')
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.woff2': 'font/woff2' }
const server = createServer((request, response) => {
  const file = join(ROOT, normalize(decodeURIComponent(new URL(request.url, 'http://x').pathname)))
  if (!file.startsWith(ROOT) || !existsSync(file) || !statSync(file).isFile()) return response.writeHead(404).end()
  response.writeHead(200, { 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' })
  createReadStream(file).pipe(response)
}).listen(0, '127.0.0.1')
await new Promise(done => server.once('listening', done))

const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu'] })
const page = await browser.newPage({ viewport: { width: 1700, height: 1200 }, deviceScaleFactor: 1 })
const problems = []
page.on('pageerror', error => problems.push(String(error)))
page.on('response', reply => { if (reply.status() >= 400 && !reply.url().endsWith('favicon.ico')) problems.push(reply.url()) })
await page.goto(`http://127.0.0.1:${server.address().port}/pipeline/review/index.html`)
await page.waitForFunction(() => window.ready)
const { ids, manifest, registry } = await page.evaluate(() => window.info)

const LODS = ['original', 'medium', 'low']
const small = { width: 520, height: 400 }
const large = { width: 800, height: 600 }
const inner = ids.filter(id => id !== 'dura')
const sheets = {}
for (const id of ids) {
  const entry = manifest.structures[id]
  const note = version => version === 'original'
    ? `Original file, ${entry.source_triangles} triangles`
    : `${version}, ${entry.lods[version].triangles} triangles, max deviation ${entry.lods[version].sampled_deviation.max_mm} mm`
  sheets[`compare-${id}`] = {
    title: `${registry[id].label}: ${entry.source_file} against the built GLB`, columns: 3,
    views: [['light', false], ['dark', false], ['dark', true]].flatMap(([theme, wire]) =>
      LODS.map(version => ({ ids: [id], version, theme, wire, caption: note(version), ...small }))),
  }
}
const pair = (extra, caption) => ['light', 'dark'].flatMap(theme => ['original', 'medium'].map(version =>
  ({ version, theme, caption: `${caption}, ${version}`, ...large, ...extra })))
sheets['together-without-dura'] = { title: 'All structures except dura, specimen colour', columns: 2,
  views: pair({ ids: inner }, 'Together') }
sheets['together-with-dura'] = { title: 'All structures with dura, specimen colour', columns: 2,
  views: pair({ ids }, 'Together') }
sheets['together-study'] = { title: 'All structures except dura, registry colours, four directions', columns: 2,
  views: [[0.6, 0.45, 1], [-1, 0.3, 0.2], [0, -1, 0.1], [0.2, 0.3, -1]].map((dir, n) =>
    ({ ids: inner, version: 'original', theme: 'light', look: 'study', dir, tags: true, caption: `Direction ${n + 1}`, ...large })) }
sheets['check-scala-vestibuli'] = { title: 'What is in ScalaVestibuli.ply? Six directions, original file', columns: 3,
  views: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(dir =>
    ({ ids: ['scala_vestibuli', 'scala_tympani', 'stapes'], focus: ['scala_vestibuli'], version: 'original', theme: 'light',
      look: 'study', dir, caption: `From ${dir.join(', ')}. Blue: ScalaVestibuli. Pale: ScalaTympani. Red: Stapes`, ...small })) }

sheets['check-dura'] = { title: 'What is in Dura.obj? Six directions, original file', columns: 3,
  views: [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map(dir =>
    ({ ids: ['dura'], version: 'original', theme: 'light', dir, caption: `From ${dir.join(', ')}`, ...small })) }

mkdirSync(OUT, { recursive: true })
const wanted = process.argv[2] ?? ''
for (const [name, spec] of Object.entries(sheets)) {
  if (!name.includes(wanted)) continue
  await page.evaluate(value => window.sheet(value), spec)
  await page.locator('#sheet').screenshot({ path: join(OUT, `${name}.jpg`), type: 'jpeg', quality: 86 })
  console.log(`  ${name}.jpg`)
}
// Dark mode mockups on the real specimen: docs/design
if ('dark-mode'.includes(wanted)) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`http://127.0.0.1:${server.address().port}/docs/design/dark-mode-mockup.html`)
  await page.waitForFunction(() => window.mockReady)
  for (const name of ['theatre', 'charcoal', 'blue']) {
    const measured = await page.evaluate(value => window.show(value), name)
    await page.screenshot({ path: join(ROOT, 'docs', 'design', `dark-${name}.jpg`), type: 'jpeg', quality: 90 })
    console.log(`  dark-${name}.jpg`, JSON.stringify(measured))
  }
}
if ('cinematic'.includes(wanted)) {
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.goto(`http://127.0.0.1:${server.address().port}/docs/design/cinematic-mockup.html`)
  await page.waitForFunction(() => window.mockReady)
  for (const name of ['overview', 'closeup']) {
    await page.evaluate(value => window.show(value), name)
    await page.screenshot({ path: join(ROOT, 'docs', 'design', `cinematic-${name}.jpg`), type: 'jpeg', quality: 92 })
    console.log(`  cinematic-${name}.jpg`)
  }
}
await browser.close()
server.close()
if (problems.length) { console.error(problems.join('\n')); process.exit(1) }

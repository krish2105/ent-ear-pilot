// Records the way through docs/DEMO_SCRIPT.md as a silent, captioned video: demo/out/ear-demo.mp4
// Needs Google Chrome and ffmpeg. Build first: npm run build
import { spawn, execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from '@playwright/test'

const OUT = 'demo/out', W = 1440, H = 900, STRIP = 72
mkdirSync(OUT, { recursive: true })
const server = spawn('npx', ['vite', 'preview', '--port', '4180', '--strictPort', '--host', '127.0.0.1'], { stdio: 'ignore', detached: true })
const wait = ms => new Promise(done => setTimeout(done, ms))
const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=metal', '--enable-gpu', '--auto-accept-this-tab-capture'] })
try {
  await wait(1500)
  const page = await browser.newPage({ viewport: { width: W, height: H + STRIP } })
  // The app sits in a frame of its own, so that the captions never cover it.
  await page.route('**/record.html', r => r.fulfill({ contentType: 'text/html', body: `<!doctype html><title>Recording</title><style>
    body{margin:0;background:#000;overflow:hidden}iframe{border:0;display:block;width:${W}px;height:${H}px}
    p{margin:0;height:${STRIP}px;display:grid;place-items:center;color:#fff;font:500 25px/1.2 system-ui;text-align:center}
    i{position:fixed;left:0;top:0;width:22px;height:22px;margin:-11px;border-radius:50%;border:2px solid #fff;background:#0007;transition:background .15s;pointer-events:none}
    i.down{background:#fff}</style><iframe src="/"></iframe><p></p><i></i>` }))
  await page.goto('http://127.0.0.1:4180/record.html')
  const app = page.frameLocator('iframe')
  await app.locator('[data-label="incus"]').waitFor()
  await wait(1500)
  await page.evaluate(() => {
    const dot = document.querySelector('i')
    Object.assign(window, { put: (x, y) => { dot.style.transform = `translate(${x}px,${y}px)` }, press: on => dot.classList.toggle('down', on), say: text => { document.querySelector('p').textContent = text } })
  })
  let at = [W / 2, H / 2]
  const go = async (x, y, ms = 550) => {
    const [x0, y0] = at, steps = Math.max(1, Math.round(ms / 16))
    for (let i = 1; i <= steps; i++) {
      const k = i / steps, e = k * k * (3 - 2 * k), px = x0 + (x - x0) * e, py = y0 + (y - y0) * e
      await Promise.all([page.mouse.move(px, py), page.evaluate(([a, b]) => window.put(a, b), [px, py]), wait(16)])
    }
    at = [x, y]
  }
  const press = async on => { await page.evaluate(v => window.press(v), on); await (on ? page.mouse.down() : page.mouse.up()) }
  const click = async target => {
    const place = typeof target === 'string' ? app.getByRole('button', { name: target, exact: true }) : target
    await place.scrollIntoViewIfNeeded()
    const b = await place.boundingBox()
    await go(b.x + b.width / 2, b.y + b.height / 2)
    await press(true); await wait(90); await press(false)
  }
  const drag = async (dx, dy, ms) => { await go(860, 420); await press(true); await go(860 + dx, 420 + dy, ms); await press(false) }
  const say = text => page.evaluate(t => window.say(t), text)
  const next = () => click('Next')

  await page.evaluate(async rate => {
    const stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 60 }, audio: false, preferCurrentTab: true })
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9', videoBitsPerSecond: rate }), parts = []
    recorder.ondataavailable = e => parts.push(e.data)
    recorder.start(1000)
    window.finish = () => new Promise(done => {
      recorder.onstop = async () => {
        const bytes = new Uint8Array(await new Blob(parts).arrayBuffer())
        let text = ''
        for (let i = 0; i < bytes.length; i += 32768) text += String.fromCharCode(...bytes.subarray(i, i + 32768))
        done(btoa(text))
      }
      recorder.stop()
    })
  }, 14_000_000)

  await say('One real scanned human ear. An educational prototype, awaiting faculty validation.')
  await wait(2500); await drag(330, 40, 2600); await drag(-330, -40, 2200); await wait(600)
  await say('Pick a part to see its name, a short text and the source.')
  await click(app.locator('[data-pick="stapes"]')); await wait(1200)
  await click('Focus'); await wait(3500)
  await click('Reset'); await wait(1000)
  await say('Spread apart, always with the label "Displaced educational view".')
  await click('Spread apart'); await wait(3500); await click('Reset'); await wait(1200)

  await say('Acute otitis media: the place on a healthy ear, the disease in real photographs.')
  await click('Lessons'); await wait(900); await click(app.locator('nav').getByRole('button', { name: /^Acute otitis media/ })); await wait(3000)
  await next(); await wait(4500)
  await say('The bulging eardrum is the key sign.')
  await next(); await wait(4500)
  await say('What the scan does not contain is drawn, and labelled "Schematic, not to scale".')
  await next(); await wait(4500)
  await click('All lessons'); await wait(700)
  await say('Cholesteatoma: from the first warning to the parts that lie close by.')
  await click(app.locator('nav').getByRole('button', { name: /^Cholesteatoma/ })); await wait(1500)
  await next(); await wait(4000); await next(); await wait(3500); await next(); await wait(3500); await next(); await wait(4500)
  await click('All lessons'); await wait(700)

  await say('The journey of sound. The movement is enlarged, for teaching only.')
  await click(app.locator('nav').getByRole('button', { name: /^The journey of sound/ })); await wait(1500)
  await next(); await wait(1200)
  if (await app.getByRole('button', { name: 'Play', exact: true }).count()) await click('Play')
  await wait(3500); await next(); await wait(5500)

  await say('Quiz: find the part on the model. Practice only, it certifies nothing.')
  await click('Quiz'); await wait(900); await click(app.getByRole('button', { name: /^Find the structure/ })); await wait(3500)
  await click(app.locator('[data-option]').first()); await wait(5500)
  await click('Leave quiz'); await wait(900)

  await say('Light mode, for a bright room.')
  await click('Light mode'); await wait(3000); await click('Dark mode'); await wait(700)
  await say('Every source, licence and open question is listed. All medical text is a draft for faculty review.')
  await click(app.getByRole('link', { name: 'Sources' })); await wait(3000)
  for (let i = 0; i < 40; i++) { await page.mouse.wheel(0, 22); await wait(30) }
  await wait(3000)

  writeFileSync(`${OUT}/raw.webm`, Buffer.from(await page.evaluate(() => window.finish()), 'base64'))
} finally {
  await browser.close()
  try { process.kill(-server.pid) } catch { /* it has stopped already */ }
}
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', `${OUT}/raw.webm`, '-r', '60', '-c:v', 'libx264', '-crf', '20', '-preset', 'fast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${OUT}/ear-demo.mp4`])
console.log(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height,avg_frame_rate:format=duration,size', '-of', 'default=nw=1', `${OUT}/ear-demo.mp4`]).toString())

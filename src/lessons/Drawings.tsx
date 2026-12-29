// Our own simple drawings. Always labelled "Schematic, not to scale".
// Nothing here is copied or traced from a book, and no size in it means anything.
import { useState, type ReactNode } from 'react'
import { lessonById, type Drawing as Name } from '../registry'
import { usePlay } from '../state/clock'
import { useEar } from '../state/store'

type Tag = [text: string, x: number, y: number, toX: number, toY: number, anchor?: 'start' | 'middle' | 'end']
function Tags({ list }: { list: Tag[] }) {
  return <g className="tags">{list.map(([text, x, y, toX, toY, anchor = 'start']) => {
    const lines = text.split('\n'), below = toY > y
    return <g key={text}>
      <path d={`M${x} ${below ? y + lines.length * 14 - 9 : y - 12}L${toX} ${toY}`} className="halo" /><path d={`M${x} ${below ? y + lines.length * 14 - 9 : y - 12}L${toX} ${toY}`} /><circle cx={toX} cy={toY} r="2.4" />
      <text textAnchor={anchor} y={y}>{lines.map((line, i) => <tspan key={line} x={x} dy={i ? 14 : 0}>{line}</tspan>)}</text>
    </g>
  })}</g>
}

/* ---------- The middle ear in section, healthy or with one disease ---------- */

type Disease = 'externa' | 'aom' | 'ome' | 'csom' | 'chole' | 'oto' | 'wax' | 'fungal'
const CAVITY = 'M150 100C140 62 160 42 188 42C218 42 232 60 230 84L228 112C214 126 212 148 226 166L232 186C262 208 300 236 352 274L338 292C286 262 240 232 204 214L176 202Z'
const DRUM = { rest: 'M150 100Q170 144 176 202', bulged: 'M150 100Q126 158 176 202' }

const SAID: Record<Disease, { healthy: Tag[]; ill: Tag[]; words: string }> = {
  externa: { words: 'Healthy: a wide canal. Disease: the skin is swollen and the canal is narrow.',
    healthy: [['Canal skin', 20, 236, 44, 178], ['Eardrum', 118, 250, 172, 184]],
    ill: [['Swollen, red skin', 14, 236, 50, 170], ['Narrow canal', 40, 62, 74, 145], ['Eardrum', 126, 250, 172, 184]] },
  aom: { words: 'Healthy: air behind the eardrum. Disease: pus fills the space and the eardrum bulges outwards.',
    healthy: [['Air', 266, 40, 208, 150], ['Eardrum', 60, 236, 169, 180], ['Eustachian tube', 200, 300, 290, 252]],
    ill: [['Eardrum bulges\noutwards', 40, 236, 143, 158], ['Pus', 266, 40, 206, 160], ['Germs come up the\nEustachian tube', 150, 296, 292, 254]] },
  ome: { words: 'Healthy: air behind the eardrum. Disease: fluid fills the space and the eardrum is whole.',
    healthy: [['Air', 266, 40, 208, 150], ['Eardrum', 60, 236, 169, 180], ['Eustachian tube', 200, 300, 290, 252]],
    ill: [['Eardrum is whole', 40, 236, 168, 176], ['Fluid', 266, 40, 206, 160], ['Eustachian tube', 200, 300, 290, 252]] },
  csom: { words: 'Healthy: a whole eardrum. Disease: a hole in the eardrum, with discharge into the canal.',
    healthy: [['Whole eardrum', 60, 236, 169, 180], ['Air', 266, 40, 208, 150]],
    ill: [['Hole in the\neardrum', 104, 236, 165, 156], ['Discharge', 14, 236, 96, 188], ['Inflamed lining', 262, 40, 222, 156]] },
  chole: { words: 'Healthy: all three ossicles whole. Disease: a sac of skin in the attic, and worn ossicles.',
    healthy: [['Attic', 60, 30, 170, 56], ['Incus', 268, 40, 202, 92]],
    ill: [['Sac of skin\nand keratin', 28, 40, 160, 72], ['Worn incus', 262, 40, 205, 104], ['Bone worn away', 88, 250, 150, 92]] },
  oto: { words: 'Healthy: the stapes is free to move. Disease: new bone holds the footplate still.',
    healthy: [['Stapes, free to move', 222, 40, 214, 114], ['Oval window', 262, 236, 231, 120]],
    ill: [['New bone holds\nthe footplate', 236, 34, 230, 104], ['Eardrum is whole', 40, 236, 168, 176]] },
  wax: { words: 'Healthy: an open canal. Disease: a plug of wax closes the canal in front of a whole eardrum.',
    healthy: [['Open canal', 30, 62, 74, 145], ['Eardrum', 118, 250, 172, 184]],
    ill: [['Plug of wax', 30, 62, 74, 145], ['Eardrum is whole', 60, 250, 172, 184]] },
  fungal: { words: 'Healthy: clean canal skin. Disease: red skin with white threads of fungus and dark spores.',
    healthy: [['Canal skin', 20, 236, 44, 184], ['Eardrum', 118, 250, 172, 184]],
    ill: [['White threads,\ndark spores', 14, 40, 70, 124], ['Red skin', 20, 236, 44, 185], ['Eardrum', 118, 250, 172, 184]] },
}

/** Threads of fungus on both walls of the canal, each with a spore head at its tip. */
const THREADS = Array.from({ length: 34 }, (_, i) => {
  const up = i % 2 === 0, x = 5 + i * 4.1, tall = 13 + (i * 7) % 12, lean = (i * 5) % 9 - 4
  const y = up ? 111 : 185 + x * 0.1, tip = up ? y + tall : y - tall
  return { line: `M${x} ${y}Q${x - lean} ${(y + tip) / 2} ${x + lean} ${tip}`, x: x + lean, y: tip }
})

function MiddleEar({ disease }: { disease: Disease }) {
  const [ill, setIll] = useState(true)
  const is = (d: Disease) => ill && disease === d
  const wet = is('aom') ? 'd-pus' : is('ome') ? 'd-fluid' : ''
  const drum = is('aom') ? DRUM.bulged : DRUM.rest
  const said = SAID[disease]
  return <>
    <div className="bar" role="group" aria-label="Compare">
      <button aria-pressed={!ill} onClick={() => setIll(false)}>Healthy</button>
      <button aria-pressed={ill} onClick={() => setIll(true)}>Disease</button>
    </div>
    <svg viewBox="0 0 360 326" role="img" aria-label={`${said.words} Now shown: ${ill ? 'disease' : 'healthy'}.`}>
      <defs>
        <linearGradient id="d-depth" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#000" stopOpacity=".34" /><stop offset=".45" stopColor="#000" stopOpacity="0" /></linearGradient>
        <radialGradient id="d-pearl" cx=".4" cy=".35"><stop offset="0" stopColor="#fff" /><stop offset=".7" stopColor="#EDE6D3" /><stop offset="1" stopColor="#CDBF9B" /></radialGradient>
        <pattern id="d-cells" width="17" height="15" patternUnits="userSpaceOnUse"><ellipse cx="5" cy="5" rx="2.6" ry="1.9" /><ellipse cx="13" cy="11" rx="1.9" ry="2.5" /></pattern>
        <clipPath id="d-inside"><path d={is('aom') ? `${DRUM.bulged}${CAVITY.replace('M150 100', 'L150 100')}` : CAVITY} /></clipPath>
      </defs>
      <rect className="d-paper" width="360" height="326" /><path className="d-bone" d="M0 70Q0 60 10 60H140Q150 18 190 18H350Q360 18 360 28V326H0Z" />
      <path className="d-cells" d="M0 70Q0 60 10 60H140Q150 18 190 18H350Q360 18 360 28V326H0Z" />
      {/* inner ear */}
      <path className="d-inner" d="M229 98C244 92 262 98 266 112C290 100 330 110 332 142C334 172 300 184 280 170C262 184 236 176 229 166C240 150 240 130 229 126Z" />
      <path className="d-coil" d="M262 140C264 118 304 114 312 138C318 158 292 168 282 154C276 144 288 136 296 142" />
      {/* canal, then its skin */}
      <path className="d-air" d="M0 112C54 106 112 116 152 98L178 204C120 198 60 188 0 184Z" />
      {is('externa')
        ? <><path className="d-skin ill" d="M0 112C54 106 112 116 152 98L157 118C116 146 60 128 0 136Z" /><path className="d-skin ill" d="M0 184C60 188 120 198 178 204L174 184C124 168 60 158 0 166Z" /></>
        : <path className={`d-line${is('fungal') ? ' ill' : ''}`} d="M0 112C54 106 112 116 152 98M178 204C120 198 60 188 0 184" />}
      {is('wax') && <path className="d-wax" d="M34 111C62 108 92 113 118 110C129 132 116 150 125 170C128 184 122 192 119 197C90 194 60 190 36 186C26 170 40 158 30 140C27 128 30 118 34 111Z" />}
      {is('fungal') && <g className="d-fungus">{THREADS.map(t => <path key={t.line} d={t.line} />)}{THREADS.map(t => <circle key={t.line} cx={t.x} cy={t.y} r="2" />)}</g>}
      {is('csom') && <path className="d-pus" d="M166 142C160 156 152 176 132 184C92 184 50 176 6 175C2 178 4 182 10 183C64 188 122 198 172 203C176 192 174 180 170 168Z" />}
      {/* middle ear space and what fills it */}
      <path className={`d-air${is('aom') || is('csom') ? ' sore' : ''}`} d={CAVITY} />
      {is('aom') && <path className="d-pus" d="M150 100Q126 158 176 202L200 190V80Z" />}
      {wet && <rect className={wet} x="110" y={is('ome') ? 66 : 30} width="250" height="270" clipPath="url(#d-inside)" />}
      <path className="d-shade" d={CAVITY} />
      {is('csom') && <path className="d-lining" d={CAVITY} />}
      {/* ossicles */}
      <g className={`d-ossicle${wet ? ' under' : ''}`}>
        {!is('chole') && <path d="M172 60C182 54 190 62 186 74C184 82 178 86 176 92L172 144C170 150 165 148 166 142L166 96C160 90 160 66 172 60Z" />}
        {is('chole') && <path d="M168 96L176 92L172 144C170 150 165 148 166 142Z" />}
        {!is('chole') && <path d="M190 66C202 60 214 66 212 76C210 82 206 84 205 90L206 112C206 118 200 118 200 112L196 90C190 86 184 72 190 66Z" />}
        {is('chole') && <path d="M200 84C208 80 213 84 210 90L207 98C208 106 202 106 201 100Z" />}
        <path className="d-stapes" d="M205 113L213 109C218 105 223 104 227 103M205 115L213 119C218 122 223 124 227 125M205 114h-1M228 99V129" />
      </g>
      {is('oto') && <path className="d-newbone" d="M222 88C232 82 242 88 240 98C238 108 230 106 224 104C216 102 216 92 222 88ZM224 124C232 120 240 126 236 134C230 140 220 134 224 124Z" />}
      {is('chole') && <g className="d-sac"><path d="M152 100C140 82 148 50 176 46C204 42 208 64 200 78C194 92 170 90 152 100Z" /><path d="M156 88C152 72 164 56 180 55C194 54 196 66 190 73M163 82C162 72 170 64 180 64" /></g>}
      {/* eardrum, over everything */}
      {is('csom') ? <path className="d-drum" d="M150 100Q159 120 164 138M171 172Q174 186 176 202" />
        : <path className={`d-drum${is('aom') ? ' ill' : ''}`} d={drum} />}
      {is('aom') && <path className="d-arrow" d="M330 270L306 252M312 262L288 244M294 250L270 234" />}
      <Tags list={ill ? said.ill : said.healthy} />
      <text className="where" x="4" y="100">Canal</text><text className="where" x="298" y="100">Inner ear</text>
    </svg>
  </>
}

/* ---------- One turn of the cochlea in section, healthy or with hydrops ---------- */

function Hydrops() {
  const [ill, setIll] = useState(true)
  const roof = ill ? 'M158 150C150 92 214 50 291 88' : 'M158 150L291 88'
  return <>
    <div className="bar" role="group" aria-label="Compare">
      <button aria-pressed={!ill} onClick={() => setIll(false)}>Healthy</button>
      <button aria-pressed={ill} onClick={() => setIll(true)}>Disease</button>
    </div>
    <svg viewBox="0 0 360 310" role="img" aria-label={`One turn of the cochlea, cut across. Healthy: Reissner's membrane is straight. Disease: the scala media is swollen and Reissner's membrane bulges into the scala vestibuli. Now shown: ${ill ? 'disease' : 'healthy'}.`}>
      <rect className="d-bone" width="360" height="310" />
      <path className="d-inner" d="M92 154C92 84 140 46 204 46C266 46 310 94 310 154C310 216 264 262 200 262C136 262 92 222 92 154Z" />
      <path className="d-media" d={`${roof}C304 110 311 146 307 178L166 162Z`} />
      <path className="d-lamina" d="M88 138L170 153V165L88 184Z" />
      <path className="d-corti" d="M196 165C202 146 224 142 240 152C250 158 252 166 254 172Z" />
      <path className="d-membrane" d="M168 162L307 178" /><path className="d-reissner" d={roof} />
      <text className="where" x="186" y={ill ? 64 : 84}>Scala vestibuli</text><text className="where" x="222" y={ill ? 116 : 136}>Scala media</text><text className="where" x="166" y="222">Scala tympani</text>
      <Tags list={[ill ? ["Reissner's membrane\nbulges", 8, 22, 180, 93] : ["Reissner's membrane", 8, 30, 206, 128], ['Basilar membrane', 226, 296, 280, 175], ['Bone', 20, 286, 116, 160]]} />
    </svg>
  </>
}

/* ---------- Hearing ---------- */

function Canal() {
  const { swing, time } = usePlay()
  const lines = Array.from({ length: 58 }, (_, i) => { const x = 12 + i * 4.6; return x + 5.2 * Math.sin(x / 14 - time * 2 * Math.PI) })
  const push = 9 * swing
  return (
    <svg viewBox="0 0 360 220" role="img" aria-label="The ear canal as a tube. Lines stand for the air: close together where it is pressed, wide apart where it is thin. The eardrum closes the tube.">
      <path className="d-bone" d="M0 0H360V220H0Z" /><path className="d-air" d="M0 62H290V140H0Z" />
      <g className="d-sound">{lines.map((x, i) => <path key={i} d={`M${x} 66V136`} />)}</g>
      <path className="d-air" d="M290 44H360V158H290Z" /><path className="d-drum" d={`M290 60Q${306 + push} 101 290 142`} />
      <Tags list={[['Sound comes in', 8, 22, 8, 78], ['Ear canal', 120, 196, 140, 128], ['Eardrum', 262, 196, 297 + push / 2, 118]]} />
    </svg>
  )
}

const LONG = 318, FROM = 24
/** How far the membrane moves along its length. Drawn by hand to show the idea, not calculated from an ear. */
const envelope = (x: number, peak: number) => x <= peak ? (x / peak) ** 1.8 : Math.exp(-(((x - peak) / 0.055) ** 2))
export const peakOf = (pitch: number) => 0.86 - 0.7 * pitch       // high notes near the base, low notes near the apex

function Cochlea({ slider }: { slider?: boolean }) {
  const moves = useEar(s => !!(s.lesson && lessonById[s.lesson]?.label))       // in the anatomy lesson it is only a map
  const { time, swing } = usePlay()
  const pitch = useEar(s => s.pitch), peak = peakOf(slider ? pitch : 0.5)
  const at = Array.from({ length: 160 }, (_, i) => i / 159)
  const wave = (x: number) => (moves ? 22 : 0) * envelope(x, peak) * Math.sin(9 * x / peak + 5 * (x / peak) ** 3 - time * 2 * Math.PI)
  const line = (f: (x: number) => number) => at.map((x, i) => `${i ? 'L' : 'M'}${(FROM + x * LONG).toFixed(1)} ${(110 + f(x)).toFixed(1)}`).join('')
  const band = `${line(x => -22 * envelope(x, peak))}${at.slice().reverse().map(x => `L${(FROM + x * LONG).toFixed(1)} ${(110 + 22 * envelope(x, peak)).toFixed(1)}`).join('')}Z`
  const media = `${line(wave)}${at.slice().reverse().map(x => `L${(FROM + x * LONG).toFixed(1)} ${(92 + wave(x)).toFixed(1)}`).join('')}Z`
  const top = FROM + peak * LONG, push = 4 * swing
  return <>
    <svg viewBox="0 0 360 236" role="img" aria-label={`The cochlea unrolled. Upper channel scala vestibuli, lower channel scala tympani, between them the thin scala media, which lies on the basilar membrane.${moves ? ` The membrane moves most ${peak > 0.6 ? 'near the apex' : peak < 0.4 ? 'near the base' : 'in the middle'}.` : ''}`}>
      <rect className="d-paper" width="360" height="236" /><path className="d-bone" d="M4 34H340Q356 34 356 60V160Q356 186 340 186H4Z" />
      <path className="d-inner" d="M20 50L334 66Q348 68 348 80V140Q348 152 334 154L20 170Z" />
      {moves && <path className="d-band" d={band} />}<path className="d-media" d={media} /><path className="d-membrane" d={line(wave)} />
      <path className="d-window" d={`M20 60Q${20 + push} 78 20 96`} /><path className="d-window round" d={`M20 126Q${20 - push} 142 20 158`} />
      <path className="d-footplate" d={`M${14 + push / 2} 62V94M${14 + push / 2} 78H0`} />
      {moves && <g className="d-peak"><path d={`M${top} 70V134`} /></g>}
      <text className="where" x={peak < 0.5 ? 220 : 60} y="67">Scala vestibuli</text><text className="where" x={peak < 0.5 ? 220 : 60} y="152">Scala tympani</text>
      <Tags list={[['Oval window\nwith the stapes', 6, 14, 20, 74], ['Round window', 6, 214, 20, 146],
        ['Basilar membrane', 222, 226, 236, 110 + wave((236 - FROM) / LONG)],
        ...(moves ? [['Moves most here', Math.min(300, Math.max(160, top)), 16, top, 72, 'middle'] as Tag] : [['Scala media', 230, 16, 246, 101] as Tag])]} />
      <text className="where" x="112" y="204">Base</text><text className="where" x="320" y="204">Apex</text>
    </svg>
    {slider && <label className="pitch"><span>Low note</span>
      <input type="range" min="0" max="1" step="0.01" value={pitch} aria-label="Pitch"
        aria-valuetext={pitch < 0.34 ? 'Low note' : pitch > 0.66 ? 'High note' : 'Middle note'} onChange={e => useEar.setState({ pitch: Number(e.target.value) })} />
      <span>High note</span></label>}
  </>
}

function HairCell() {
  const { swing, time } = usePlay()
  const lean = 13 * swing, open = Math.max(0, swing), lift = -4 * swing
  const hairs = [[-20, 26], [-7, 38], [6, 50], [19, 62]] as const
  return (
    <svg viewBox="0 0 360 300" role="img" aria-label="One hair cell. When its hairs bend towards the tallest one, channels open and the nerve fibre below carries a signal.">
      <rect className="d-paper" width="360" height="300" /><path className="d-tectorial" d="M36 40C110 22 250 22 330 44V64C250 48 110 48 36 58Z" />
      <g transform={`translate(0 ${lift})`}>
        <path className="d-basilar" d="M30 246H330V258H30Z" />
        <path className="d-support" d="M72 246C76 190 92 150 118 132H138C130 170 130 214 146 246ZM288 246C284 190 268 150 242 132H222C230 170 230 214 214 246Z" />
        <path className="d-cell" d="M146 134H214C222 170 216 218 180 224C144 218 138 170 146 134Z" />
        <circle className="d-nucleus" cx="180" cy="192" r="12" />
        <path className="d-plate" d="M142 134H218" />
        {hairs.map(([x, tall]) => <path key={x} className="d-hair" d={`M${180 + x} 132Q${180 + x} ${132 - tall / 2} ${180 + x + lean * tall / 62} ${132 - tall}`} />)}
        <path className="d-nerve" d="M180 226C180 262 200 274 214 298" />
        {open > 0.15 && [0, 1, 2].map(i => { const k = (time * 3 + i / 3) % 1; return <circle key={i} className="d-signal" cx={180 + 34 * k ** 1.6} cy={228 + 70 * k} r="3.6" opacity={open} /> })}
      </g>
      <Tags list={[['Tectorial membrane', 14, 16, 90, 40], ['Hair bundle', 262, 104, 202 + lean / 2, 92], ['Hair cell', 30, 120, 150, 168], ['Basilar membrane', 14, 284, 60, 252], ['Nerve fibre', 250, 288, 197, 268]]} />
    </svg>
  )
}

const DISEASES: string[] = ['externa', 'aom', 'ome', 'csom', 'chole', 'oto', 'wax', 'fungal'] satisfies Disease[]

export function Drawing({ name }: { name: Name }) {
  const picture: ReactNode = DISEASES.includes(name) ? <MiddleEar disease={name as Disease} />
    : name === 'hydrops' ? <Hydrops /> : name === 'canal' ? <Canal /> : name === 'haircell' ? <HairCell /> : <Cochlea slider={name === 'cochlea_pitch'} />
  return <figure className="drawing">{picture}<figcaption>Schematic, not to scale</figcaption></figure>
}

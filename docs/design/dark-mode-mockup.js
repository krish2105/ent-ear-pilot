// Three dark looks on the real specimen. A picture for choosing colours, not app code.
import * as THREE from 'three'
import { byId, geometryOf } from '/pipeline/review/review.js'

const LOOKS = {
  theatre:  { name: 'Theatre green-black', bg: '#0C1312', panel: '#161F1D', raised: '#22302D', ink: '#E6ECEA', muted: '#A3B1AD', line: '#34423F', edge: '#6B7D78', accent: '#6FC3B2', warn: '#E8B26A', rim: '#CFE6E0' },
  charcoal: { name: 'Neutral charcoal', bg: '#121213', panel: '#1D1D1F', raised: '#2B2B2E', ink: '#ECECEB', muted: '#ABABA9', line: '#3A3A3D', edge: '#7A7A7E', accent: '#9CC4E4', warn: '#E8B26A', rim: '#E4E6E8' },
  blue:     { name: 'Deep blue-black', bg: '#0A101C', panel: '#141D2D', raised: '#202C42', ink: '#E6ECF5', muted: '#A1AEC2', line: '#313E55', edge: '#6C7C98', accent: '#93B7F5', warn: '#E8B26A', rim: '#CBD9F2' },
}
const TODAY = { bg: '#0E1514' }
const SHOWN = ['tympanic_membrane', 'malleus', 'incus', 'stapes', 'chorda_tympani', 'facial_nerve', 'scala_vestibuli', 'scala_tympani']
const SELECTED = 'incus'
const VIEW = new THREE.Vector3(-0.35, 0.25, -1).normalize()
const W = 856, H = 840

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(2)
renderer.setSize(W, H)

async function draw(look, { rim = true, outline = true } = {}) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(look.bg)
  const box = new THREE.Box3()
  const meshes = []
  for (const id of SHOWN) {
    const { geometry, map } = await geometryOf(id, 'medium')
    const mesh = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({
      map, vertexColors: !!geometry.attributes.color, roughness: 0.55, metalness: 0 }))
    mesh.name = id
    scene.add(mesh); meshes.push(mesh); box.union(geometry.boundingBox)
    if (outline && id === SELECTED) {
      const shell = new THREE.MeshBasicMaterial({ color: look.accent, side: THREE.BackSide })
      shell.onBeforeCompile = shader => {
        shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.09;')
      }
      scene.add(new THREE.Mesh(geometry, shell))
    }
  }
  const centre = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() / 2
  const camera = new THREE.PerspectiveCamera(28, W / H, 0.5, 500)
  camera.position.copy(centre).addScaledVector(VIEW, radius / Math.sin(Math.PI * 14 / 180) / 1.02)
  camera.lookAt(centre)
  camera.updateMatrixWorld()
  const add = (colour, power, x, y, z) => {
    const light = new THREE.DirectionalLight(colour, power)
    light.position.set(x, y, z).applyQuaternion(camera.quaternion).add(centre)
    light.target.position.copy(centre)
    scene.add(light, light.target)
  }
  add('#ffffff', 2.5, -0.6, 0.9, 0.8)
  if (rim) { add(look.rim, 2.6, 0.9, 0.3, -0.7); add(look.rim, 1.6, -0.7, -0.8, -0.5) }
  scene.add(new THREE.HemisphereLight('#ffffff', '#6d7371', rim ? 0.75 : 0.9))
  renderer.render(scene, camera)
  return { camera, meshes, url: renderer.domElement.toDataURL() }
}

// A label must point at something the viewer can see: use the visible vertex
// closest to the middle of all visible ones.
function anchors({ camera, meshes }) {
  const ray = new THREE.Raycaster()
  return meshes.map(mesh => {
    const place = mesh.geometry.attributes.position
    const seen = []
    for (let i = 0; i < place.count; i += Math.ceil(place.count / 70)) {
      const point = new THREE.Vector3().fromBufferAttribute(place, i)
      ray.set(camera.position, point.clone().sub(camera.position).normalize())
      const hit = ray.intersectObjects(meshes)[0]
      if (hit?.object === mesh && hit.distance > camera.position.distanceTo(point) - 0.05) seen.push(point.project(camera))
    }
    if (!seen.length) return null
    const mx = seen.reduce((t, p) => t + p.x, 0) / seen.length, my = seen.reduce((t, p) => t + p.y, 0) / seen.length
    const best = seen.sort((a, b) => Math.hypot(a.x - mx, a.y - my) - Math.hypot(b.x - mx, b.y - my))[0]
    return { id: mesh.name, x: (best.x + 1) / 2 * W, y: (1 - best.y) / 2 * H }
  }).filter(Boolean)
}

const channel = v => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
const light = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
const rgb = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
const ratio = (a, b) => { const [x, y] = [light(a), light(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05) }

// How well does the specimen's outline stand out from the background?
async function outlineContrast(look, options) {
  await draw(look, { ...options, outline: false })
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H
  const pen = canvas.getContext('2d'); pen.drawImage(renderer.domElement, 0, 0, W, H)
  const { data } = pen.getImageData(0, 0, W, H), back = rgb(look.bg)
  const at = (x, y) => { const i = (y * W + x) * 4; return [data[i], data[i + 1], data[i + 2]] }
  const isBack = (x, y) => at(x, y).every((v, n) => Math.abs(v - back[n]) <= 1)
  const found = []
  for (let y = 4; y < H - 4; y++) for (let x = 4; x < W - 4; x++) {
    if (isBack(x, y)) continue
    // three pixels inside the edge, past the smoothed border
    if ([[3, 0], [-3, 0], [0, 3], [0, -3]].some(([dx, dy]) => isBack(x + dx, y + dy)) &&
        [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => !isBack(x + dx, y + dy))) found.push(ratio(at(x, y), back))
  }
  found.sort((a, b) => a - b)
  return { median: +found[found.length >> 1].toFixed(2), below3to1: +(found.filter(v => v < 3).length / found.length * 100).toFixed(1) + '%' }
}

const REGIONS = { middle_ear: 'Middle ear', inner_ear: 'Inner ear', nerves: 'Nerves', vessels: 'Vessels', surroundings: 'Surroundings' }
document.querySelector('#tree').innerHTML = '<h1>Ear explorer</h1><div class="search">Find a structure</div>' +
  Object.entries(REGIONS).map(([key, title]) => `<h2>${title}</h2>` + Object.values(byId)
    .filter(s => s.region === key && s.status === 'available')
    .map(s => `<div class="row ${s.id === SELECTED ? 'on' : ''} ${SHOWN.includes(s.id) ? '' : 'off'}">${s.label}${SHOWN.includes(s.id) ? '' : '<span>Hidden</span>'}</div>`).join('')).join('')

window.show = async name => {
  const look = LOOKS[name]
  for (const [key, value] of Object.entries(look)) if (value[0] === '#') document.body.style.setProperty(`--${key}`, value)
  const scene = await draw(look)
  document.querySelector('#stage img').src = scene.url
  await document.querySelector('#stage img').decode()
  document.querySelector('#mark').textContent = `Design mockup: ${look.name}. Specimen: OpenEar Delta, CC BY 4.0. Lighting is illustrative.`
  const found = anchors(scene), names = document.querySelector('#names'), svg = document.querySelector('svg')
  names.replaceChildren(); svg.replaceChildren()
  const order = [...found].sort((a, b) => a.x - b.x), half = Math.ceil(order.length / 2)
  for (const [side, group] of [['left', order.slice(0, half)], ['right', order.slice(half)]]) {
    group.sort((a, b) => a.y - b.y)
    let last = 20
    group.forEach(item => {
      const y = last = Math.max(item.y, last + 46), on = item.id === SELECTED ? 'on' : ''
      const tag = document.createElement('div')
      tag.className = `name ${on}`; tag.textContent = byId[item.id].label
      tag.style.top = `${y}px`; tag.style[side] = '20px'
      names.append(tag)
      const start = side === 'left' ? 26 + tag.offsetWidth : W - 26 - tag.offsetWidth
      const bend = side === 'left' ? Math.max(start + 14, 175) : Math.min(start - 14, W - 175)
      svg.insertAdjacentHTML('beforeend', `<path class="${on}" d="M${start} ${y}H${bend}L${item.x} ${item.y}"/><circle class="${on}" cx="${item.x}" cy="${item.y}" r="${on ? 4 : 2.5}"/>`)
    })
  }
  const pair = (a, b) => +ratio(rgb(look[a]), rgb(look[b])).toFixed(1)
  const study = Object.values(byId).filter(s => s.status === 'available').map(s => [s.id, +ratio(rgb(s.study_colour), rgb(look.bg)).toFixed(1)])
  return {
    text: Object.fromEntries(['ink', 'muted', 'accent', 'warn'].map(k => [k, [pair(k, 'bg'), pair(k, 'panel'), pair(k, 'raised')]])),
    edge: [pair('edge', 'bg'), pair('edge', 'panel')], line: [pair('line', 'bg'), pair('line', 'panel')], buttonText: pair('bg', 'accent'),
    studyBelow3: study.filter(([, v]) => v < 3),
    outline: await outlineContrast(look, { rim: true }), outlineNoRim: await outlineContrast(look, { rim: false }),
  }
}
await document.fonts.load('16px Archivo'); await document.fonts.load('16px Literata')
window.mockReady = true

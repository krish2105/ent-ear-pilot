// Dark theatre mockup on the real specimen. For choosing a look, not app code.
// Only light, lens and surface shine are designed here. Shapes and colours come
// from the source files; no surface detail is added.
import * as THREE from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js'
import { BokehPass } from 'three/addons/postprocessing/BokehPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { byId, geometryOf } from '/pipeline/review/review.js'

const W = 1440, H = 900
const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFShadowMap
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.toneMappingExposure = 0.8
const room = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture

function backdrop(cx, cy) {
  const c = document.createElement('canvas'); c.width = W; c.height = H
  const pen = c.getContext('2d')
  const g = pen.createRadialGradient(cx * W, cy * H, 40, cx * W, cy * H, W * 0.62)
  g.addColorStop(0, '#3a4845'); g.addColorStop(0.45, '#212b29'); g.addColorStop(1, '#141a19')
  pen.fillStyle = g; pen.fillRect(0, 0, W, H)
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace
  return t
}

export async function render({ ids, focus, dir, zoom = 1, shift = [0, 0], blur = 0, selected, width = W, height = H, roll = 0 }) {
  renderer.setPixelRatio(width === W ? 2 : 1)
  renderer.setSize(width, height)
  const scene = new THREE.Scene()
  scene.background = backdrop(0.5 - shift[0], 0.5 - shift[1])
  scene.environment = room
  scene.environmentIntensity = 0.16
  const box = new THREE.Box3(), meshes = []
  for (const id of ids) {
    const { geometry, map } = await geometryOf(id, 'high')
    const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({
      map, vertexColors: !!geometry.attributes.color, roughness: 0.5, metalness: 0,
      clearcoat: 0.7, clearcoatRoughness: 0.24 }))
    mesh.castShadow = mesh.receiveShadow = true
    mesh.name = id
    scene.add(mesh); meshes.push(mesh)
    if (focus.includes(id)) box.union(geometry.boundingBox)
    if (id === selected) {
      const shell = new THREE.MeshBasicMaterial({ color: '#7FD6C3', side: THREE.BackSide, toneMapped: false })
      shell.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <begin_vertex>', 'vec3 transformed = position + normal * 0.045;') }
      scene.add(new THREE.Mesh(geometry, shell))
    }
  }
  const centre = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() / 2
  const camera = new THREE.PerspectiveCamera(30, width / height, 1, 300)
  const distance = radius / Math.sin(Math.PI * 15 / 180) / zoom
  camera.position.copy(centre).addScaledVector(new THREE.Vector3(...dir).normalize(), distance)
  camera.lookAt(centre)
  camera.rotateZ(roll)
  camera.setViewOffset(width, height, shift[0] * width, shift[1] * height, width, height)
  camera.updateMatrixWorld()
  const lamp = (colour, power, x, y, z, shadow) => {
    const light = new THREE.DirectionalLight(colour, power)
    light.position.set(x, y, z).multiplyScalar(40).applyQuaternion(camera.quaternion).add(centre)
    light.target.position.copy(centre)
    if (shadow) {
      light.castShadow = true
      light.shadow.mapSize.set(4096, 4096)
      Object.assign(light.shadow.camera, { left: -22, right: 22, top: 22, bottom: -22, near: 1, far: 120 })
      light.shadow.normalBias = 0.05
      light.shadow.radius = 5
    }
    scene.add(light, light.target)
  }
  lamp('#ffe9cf', 3.4, -0.55, 0.75, 0.75, true)   // warm theatre lamp
  lamp('#a9d6cc', 2.0, 0.9, 0.25, -0.75)          // drape-coloured edge light
  lamp('#ffc9a0', 0.5, -0.8, -0.7, -0.4)
  const composer = new EffectComposer(renderer)
  composer.addPass(new RenderPass(scene, camera))
  const shade = new GTAOPass(scene, camera, width, height)
  shade.updateGtaoMaterial({ radius: 1.6, distanceExponent: 1.4, thickness: 1.5, scale: 1.1 })
  shade.blendIntensity = 0.85
  composer.addPass(shade)
  if (blur) {
    const target = meshes.find(m => m.name === selected)?.geometry.boundingBox.getCenter(new THREE.Vector3()) ?? centre
    composer.addPass(new BokehPass(scene, camera, { focus: camera.position.distanceTo(target), aperture: blur, maxblur: 0.006 }))
  }
  composer.addPass(new OutputPass())
  composer.render()
  const url = renderer.domElement.toDataURL('image/jpeg', 0.95)
  composer.dispose()
  return { url, camera, meshes }
}
window.cine = render

const SHOTS = {
  overview: { ids: ['tympanic_membrane', 'malleus', 'incus', 'stapes', 'chorda_tympani', 'facial_nerve', 'scala_vestibuli', 'scala_tympani'],
    focus: ['tympanic_membrane', 'malleus', 'incus', 'stapes', 'facial_nerve', 'scala_vestibuli', 'scala_tympani'],
    dir: [-0.35, 0.25, -1], zoom: 1.12, shift: [-0.11, 0.03], selected: 'incus', left: 470, right: 1250,
    text: 'The incus has a body with a short process and a long process. Its joint with the malleus is a saddle joint.' },
  closeup: { ids: ['malleus', 'incus', 'stapes', 'chorda_tympani', 'facial_nerve', 'scala_vestibuli', 'scala_tympani'],
    focus: ['malleus', 'incus', 'stapes'], dir: [-0.82, 0.3, -0.05], zoom: 0.98, shift: [-0.09, 0.07], selected: 'stapes', blur: 0.0009,
    left: 470, right: 1270, text: 'The stapes has a head, two legs and a footplate. The joint between incus and stapes is a synovial joint.' },
}

// A label points at the vertex with the most visible surface around it.
function anchors({ camera, meshes }) {
  const ray = new THREE.Raycaster()
  return meshes.map(mesh => {
    const place = mesh.geometry.attributes.position, seen = []
    for (let i = 0; i < place.count; i += Math.ceil(place.count / 260)) {
      const point = new THREE.Vector3().fromBufferAttribute(place, i)
      const flat = point.clone().project(camera)
      if (Math.abs(flat.x) > 0.95 || Math.abs(flat.y) > 0.85) continue
      ray.set(camera.position, point.clone().sub(camera.position).normalize())
      const hit = ray.intersectObjects(meshes)[0]
      if (hit?.object === mesh && hit.distance > camera.position.distanceTo(point) - 0.05) seen.push(flat)
    }
    if (seen.length < 3) return null
    // the spot with the most visible surface around it, so the dot is not on an edge
    const crowd = p => seen.map(q => Math.hypot((p.x - q.x) * W / H, p.y - q.y)).sort((m, n) => m - n).slice(0, Math.ceil(seen.length * 0.45)).reduce((t, d) => t + d, 0)
    const best = seen.map(p => [crowd(p), p]).sort((m, n) => m[0] - n[0])[0][1]
    return { id: mesh.name, x: (best.x + 1) / 2 * W, y: (1 - best.y) / 2 * H }
  }).filter(Boolean)
}

window.show = async name => {
  const shot = SHOTS[name], result = await render(shot)
  const image = document.querySelector('#shot')
  image.src = result.url
  await image.decode()
  document.querySelector('#about h2').textContent = byId[shot.selected].label
  document.querySelector('#about p').textContent = shot.text
  document.querySelector('#list').innerHTML = Object.values(byId).filter(s => s.status === 'available').map(s =>
    `<div class="row ${s.id === shot.selected ? 'on' : shot.ids.includes(s.id) ? '' : 'off'}">${shot.ids.includes(s.id) ? '' : '<small>Hidden</small>'}${s.label}</div>`).join('')
  const names = document.querySelector('#names'), svg = document.querySelector('svg')
  names.replaceChildren(); svg.replaceChildren()
  const order = anchors(result).sort((a, b) => a.x - b.x), half = Math.ceil(order.length / 2)
  for (const [side, group] of [[-1, order.slice(0, half)], [1, order.slice(half)]]) {
    let last = 60
    for (const item of group.sort((a, b) => a.y - b.y)) {
      const y = last = Math.max(Math.min(item.y, 640), last + 48), on = item.id === shot.selected ? 'on' : ''
      const tag = document.createElement('div')
      tag.className = `name ${on}`; tag.textContent = byId[item.id].label; tag.style.top = `${y}px`
      if (side < 0) { tag.style.right = `${W - shot.left}px`; tag.style.textAlign = 'right' } else tag.style.left = `${shot.right}px`
      names.append(tag)
      const start = side < 0 ? shot.left + 8 : shot.right - 8
      svg.insertAdjacentHTML('beforeend', `<path class="${on}" d="M${start} ${y}h${side * -22}L${item.x} ${item.y}"/><circle class="${on}" cx="${item.x}" cy="${item.y}" r="${on ? 5.5 : 4}"/>`)
    }
  }
}
await document.fonts.load('16px Archivo'); await document.fonts.load('16px Literata')
window.mockReady = true

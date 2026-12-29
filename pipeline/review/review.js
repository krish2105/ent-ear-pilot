// Draws source meshes and built GLB files with one camera and one light, so
// the two can be compared fairly. A checking tool, not part of the app.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'
import { PLYLoader } from 'three/addons/loaders/PLYLoader.js'

const folder = item => `/assets/source/${item.source_set ?? 'delta-colour'}/`
const registry = (await (await fetch('/data/structures.json')).json()).structures
const manifest = await (await fetch('/public/models/manifest.json')).json()
const shared = new THREE.Matrix4().set(...manifest.shared_transform_row_major.flat())
export const ids = registry.filter(s => s.status === 'available').map(s => s.id)
export const byId = Object.fromEntries(registry.map(s => [s.id, s]))

export const THEMES = {
  light: { bg: '#E3E7E5', ink: '#16211F', key: 2.4, fill: 1.5 },
  dark: { bg: '#0E1514', ink: '#E6ECEA', key: 2.4, fill: 0.9 },
}

const renderer = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setPixelRatio(2)
renderer.localClippingEnabled = true

const cache = new Map()
export async function geometryOf(id, version) {
  const name = `${id}/${version}`
  if (!cache.has(name)) cache.set(name, load(id, version))
  return cache.get(name)
}
async function load(id, version) {
  const item = byId[id]
  let geometry, map = null
  if (version === 'original') {
    const url = folder(item) + item.source_file
    geometry = item.source_file.endsWith('.ply')
      ? await new PLYLoader().loadAsync(url)
      : (await new OBJLoader().loadAsync(url)).children[0].geometry
    if (!geometry.attributes.normal) geometry.computeVertexNormals()
    geometry.applyMatrix4(shared)
    if (item.texture_file) {
      map = await new THREE.TextureLoader().loadAsync(folder(item) + item.texture_file)
      map.colorSpace = THREE.SRGBColorSpace
    }
  } else {
    const file = manifest.structures[id].lods[version].file
    const gltf = await new GLTFLoader().loadAsync('/public/models/' + file)
    gltf.scene.updateMatrixWorld(true)
    let mesh
    gltf.scene.traverse(o => { if (o.isMesh) mesh = o })
    geometry = mesh.geometry.clone().applyMatrix4(mesh.matrixWorld)
    map = mesh.material.map
  }
  geometry.computeBoundingBox()
  return { geometry, map }
}

// view: { ids, version, theme, look, wire, dir, up, focus, ghost, cut, width, height, zoom, tags }
// cut: { ids, normal, at } removes one side of a plane and paints the inside flat, as a sawn face.
async function draw(view) {
  const theme = typeof view.theme === 'string' ? THEMES[view.theme] : view.theme
  const { width, height } = view
  renderer.setSize(width, height)
  renderer.toneMapping = THREE.NoToneMapping
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(theme.bg)
  const box = new THREE.Box3()
  for (const id of view.ids) {
    const { geometry, map } = await geometryOf(id, view.version)
    const ghost = view.ghost?.includes(id)
    const study = view.look === 'study' || (!map && !geometry.attributes.color)
    const material = new THREE.MeshStandardMaterial({
      color: study ? byId[id].study_colour : '#ffffff', roughness: 0.6, metalness: 0,
      map: study ? null : map, vertexColors: !study && !!geometry.attributes.color,
      wireframe: !!view.wire, transparent: ghost, opacity: ghost ? 0.18 : 1, depthWrite: !ghost,
    })
    scene.add(new THREE.Mesh(geometry, material))
    if (view.cut?.ids.includes(id)) {
      const normal = new THREE.Vector3(...view.cut.normal).normalize()
      const through = (await geometryOf(view.cut.at, view.version)).geometry.boundingBox.getCenter(new THREE.Vector3())
      material.clippingPlanes = [new THREE.Plane().setFromNormalAndCoplanarPoint(normal, through)]
      scene.add(new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({
        color: new THREE.Color(byId[id].study_colour).multiplyScalar(0.8), side: THREE.BackSide,
        clippingPlanes: material.clippingPlanes })))
    }
    if (!view.focus || view.focus.includes(id)) box.union(geometry.boundingBox)
  }
  const centre = box.getCenter(new THREE.Vector3())
  const radius = box.getSize(new THREE.Vector3()).length() / 2
  const camera = new THREE.PerspectiveCamera(28, width / height, 0.5, 1000)
  const dir = new THREE.Vector3(...(view.dir ?? [0.6, 0.45, 1])).normalize()
  camera.position.copy(centre).addScaledVector(dir, radius / Math.sin(Math.PI * 14 / 180) / (view.zoom ?? 1.15))
  if (view.up) camera.up.set(...view.up)
  camera.lookAt(centre)
  const key = new THREE.DirectionalLight('#ffffff', theme.key)
  key.position.set(-0.6, 0.9, 0.8).applyQuaternion(camera.quaternion).add(centre)
  key.target.position.copy(centre)
  scene.add(key, key.target, new THREE.HemisphereLight('#ffffff', theme.ground ?? '#8a8f8d', theme.fill))
  renderer.render(scene, camera)
  const tags = view.tags ? view.ids.map(id => ({ text: byId[id].label, colour: byId[id].study_colour })) : []
  return { url: renderer.domElement.toDataURL('image/png'), theme, tags }
}

window.sheet = async ({ title, columns, views }) => {
  document.querySelector('h1').textContent = title
  document.querySelector('#credit').textContent =
    'Specimen: OpenEar Delta, Sieber et al., doi.org/10.5281/zenodo.4362584 and doi.org/10.5281/zenodo.1473724, CC BY 4.0. ' +
    'Prepared post-mortem tissue. Orientation and side not verified.'
  const grid = document.querySelector('#grid')
  grid.style.gridTemplateColumns = `repeat(${columns}, max-content)`
  grid.replaceChildren()
  for (const view of views) {
    const { url, theme, tags } = await draw(view)
    const figure = document.createElement('figure')
    const image = new Image(view.width, view.height)
    image.src = url
    await image.decode()
    const caption = document.createElement('figcaption')
    caption.textContent = view.caption ?? ''
    caption.style.color = theme.ink
    figure.append(image, caption)
    const legend = document.createElement('ul')
    legend.style.color = theme.ink
    for (const tag of tags) {
      const line = document.createElement('li')
      const chip = document.createElement('i')
      chip.style.background = tag.colour
      line.append(chip, tag.text)
      legend.append(line)
    }
    figure.append(legend)
    grid.append(figure)
  }
}
window.info = { ids, manifest, registry: byId }
window.ready = true

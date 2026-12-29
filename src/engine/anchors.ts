// Finds, for every visible structure, a point on its surface that is really seen,
// well away from its edge. Draws each structure in its own flat colour into a small
// hidden picture, then picks the pixel deepest inside each colour.
import * as THREE from 'three'
import { useEar } from '../state/store'
import { boxOf, freeArea, meshes, planesFrom } from './scene'

const WIDTH = 320
const target = new THREE.WebGLRenderTarget(1, 1, { depthBuffer: true })
const scene = new THREE.Scene()
scene.matrixWorldAutoUpdate = false
export type Found = { id: string; point: THREE.Vector3 }
/** left and right: outer edges of the model on screen, as a share of the width. */
export type Survey = { found: Found[]; left: number; right: number }

/** Distance of every pixel to the nearest pixel of another colour, in steps. */
function depthInside(ids: Uint8Array, w: number, h: number): Uint16Array {
  const d = new Uint16Array(w * h)
  for (let i = 0; i < d.length; i++) {
    const x = i % w, y = (i / w) | 0
    if (!ids[i] || !x || !y || x === w - 1 || y === h - 1 || ids[i - 1] !== ids[i] || ids[i - w] !== ids[i]) d[i] = ids[i] ? 1 : 0
    else d[i] = Math.min(d[i - 1]!, d[i - w]!) + 1
  }
  for (let i = d.length - 1; i >= 0; i--) {
    const x = i % w, y = (i / w) | 0
    if (!d[i]) continue
    if (x === w - 1 || y === h - 1 || ids[i + 1] !== ids[i] || ids[i + w] !== ids[i]) d[i] = 1
    else d[i] = Math.min(d[i]!, d[i + 1]! + 1, d[i + w]! + 1)
  }
  return d
}

type Shown = [string, THREE.Mesh][]

/** Paints flat colours and gives back one structure number per pixel. 0 is empty. */
function paint(gl: THREE.WebGLRenderer, camera: THREE.Camera, shown: Shown, ghosts: boolean, w: number, h: number): Uint8Array {
  const planes = planesFrom(useEar.getState().clip)
  const clearColour = gl.getClearColor(new THREE.Color()), clearAlpha = gl.getClearAlpha(), before = gl.getRenderTarget()
  const shadows = gl.shadowMap.autoUpdate
  gl.shadowMap.autoUpdate = false
  scene.clear()
  shown.forEach(([, mesh], i) => {
    if (!!mesh.userData.ghost !== ghosts) return
    const flat = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, clippingPlanes: planes, toneMapped: false })
    flat.color.setRGB((i + 1) / 255, 0, 0)
    const copy = new THREE.Mesh(mesh.geometry, flat)
    copy.matrixAutoUpdate = false
    copy.matrixWorld.copy(mesh.matrixWorld)
    scene.add(copy)
  })
  target.setSize(w, h)
  gl.setRenderTarget(target)
  gl.setClearColor(0x000000, 0)
  gl.clear()
  gl.render(scene, camera)
  const pixels = new Uint8Array(w * h * 4)
  gl.readRenderTargetPixels(target, 0, 0, w, h, pixels)
  scene.children.forEach(o => ((o as THREE.Mesh).material as THREE.Material).dispose())
  gl.setRenderTarget(before)
  gl.setClearColor(clearColour, clearAlpha)
  gl.shadowMap.autoUpdate = shadows
  return Uint8Array.from({ length: w * h }, (_, i) => pixels[i * 4]!)
}

/**
 * The direction from which the structures cover each other least. Stays near the present
 * direction unless another one shows clearly more.
 */
export function clearestView(gl: THREE.WebGLRenderer, ids: string[], now: THREE.Vector3, up: THREE.Vector3): THREE.Vector3 {
  const ball = boxOf(ids, true).getBoundingSphere(new THREE.Sphere()), size = 96
  if (ball.isEmpty()) return now
  const camera = new THREE.OrthographicCamera(-ball.radius, ball.radius, ball.radius, -ball.radius, 0.1, 400)
  const { visible } = useEar.getState()
  const shown = [...meshes].filter(([key]) => visible[key])
  const solid = ids.filter(id => !meshes.get(id)?.userData.ghost), wanted = solid.length ? solid : ids
  const own = wanted.map(id => shown.findIndex(([key]) => key === id) + 1).filter(n => n > 0)
  const level = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up)
  const ways = [now.clone().normalize()]
  for (const phi of [60, 90, 120]) for (let theta = 0; theta < 360; theta += 45) {
    ways.push(new THREE.Vector3().setFromSphericalCoords(1, phi * Math.PI / 180, theta * Math.PI / 180).applyQuaternion(level))
  }
  const seen = ways.map(way => {
    camera.up.copy(up)
    camera.position.copy(ball.center).addScaledVector(way, 200)
    camera.lookAt(ball.center)
    camera.updateMatrixWorld()
    const count = new Uint32Array(256)
    for (const v of paint(gl, camera, shown, !solid.length, size, size)) count[v]!++
    return own.map(n => count[n]!)
  })
  // Each structure counts as the share of its best view, so a small one weighs as much as a large one.
  const most = own.map((_, i) => Math.max(1, ...seen.map(s => s[i]!)))
  const score = ways.map((way, w) => seen[w]!.reduce((sum, n, i) => sum + n / most[i]!, 0) * (1 + 0.35 * way.dot(ways[0]!)))
  return ways[score.indexOf(Math.max(...score))]!
}

export function findAnchors(gl: THREE.WebGLRenderer, camera: THREE.Camera, width: number, height: number): Survey {
  const w = WIDTH, h = Math.max(1, Math.round(WIDTH * height / width))
  const { visible, clip } = useEar.getState()
  const planes = planesFrom(clip)
  const shown = [...meshes].filter(([id]) => visible[id])
  const solid = paint(gl, camera, shown, false, w, h)
  const through = shown.some(([, m]) => m.userData.ghost) ? paint(gl, camera, shown, true, w, h) : null
  // A see-through part is best labelled where nothing solid lies behind it.
  through?.forEach((id, i) => { if (id && !solid[i]) solid[i] = id })

  const inside = depthInside(solid, w, h)
  let left = w, right = 0
  solid.forEach((id, i) => { if (id) { left = Math.min(left, i % w); right = Math.max(right, i % w) } })
  // Point only at places that no words or labels cover. The picture's first row is the bottom of the screen.
  const area = freeArea(width, height), beside = area.phone ? 0 : 120
  solid.forEach((id, i) => {
    const x = (i % w) / w * width, y = (1 - ((i / w) | 0) / h) * height
    if (id && (x < area.left + beside || x > area.right - beside || y < area.top || y > area.bottom)) solid[i] = 0
  })
  const best = new Map<number, number>()
  solid.forEach((id, i) => { if (id && inside[i]! > (inside[best.get(id) ?? -1] ?? 1)) best.set(id, i) })

  const ray = new THREE.Raycaster(), found: Found[] = []
  for (const [number, i] of best) {
    const [id, mesh] = shown[number - 1]!
    const spot = new THREE.Vector2(((i % w) + 0.5) / w * 2 - 1, (((i / w) | 0) + 0.5) / h * 2 - 1)
    ray.setFromCamera(spot, camera)
    const side = (mesh.material as THREE.Material).side
    ;(mesh.material as THREE.Material).side = THREE.DoubleSide
    const hit = ray.intersectObject(mesh, false).find(x => planes.every(p => p.distanceToPoint(x.point) >= 0))
    ;(mesh.material as THREE.Material).side = side
    if (hit) found.push({ id, point: hit.point })
  }
  return { found, left: left / w, right: right / w }
}

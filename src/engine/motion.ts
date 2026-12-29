// The hearing movement: malleus and incus turn as one block, the stapes slides like a piston,
// the eardrum follows the malleus and stays still at its rim. Shapes are never changed on disk.
// The turning axis is chosen for illustration from the shapes, so the app always shows
// "Schematic motion, greatly exaggerated" with it.
import * as THREE from 'three'
import { stepOf, useEar } from '../state/store'
import { swing } from '../state/clock'
import { meshes, UP } from './scene'

const PUSH = 0.85           // mm on screen at the tip of the malleus. Far larger than in life.
export const MOVED = ['tympanic_membrane', 'malleus', 'incus', 'stapes']
export const drumPush = { value: new THREE.Vector3() }

type Rig = { pivot: THREE.Vector3; axis: THREE.Vector3; angle: number; tip: THREE.Vector3; joint: THREE.Vector3; piston: THREE.Vector3; made: string }
let rig: Rig | null = null

const pointsOf = (id: string) => meshes.get(id)?.geometry.attributes.position as THREE.BufferAttribute | undefined
function mean(p: THREE.BufferAttribute, keep: (v: THREE.Vector3) => boolean = () => true) {
  const sum = new THREE.Vector3(), v = new THREE.Vector3()
  let n = 0
  for (let i = 0; i < p.count; i++) if (keep(v.fromBufferAttribute(p, i))) { sum.add(v); n++ }
  return sum.divideScalar(Math.max(1, n))
}
function farthest(p: THREE.BufferAttribute, score: (v: THREE.Vector3) => number) {
  const v = new THREE.Vector3(), best = new THREE.Vector3()
  let top = -Infinity
  for (let i = 0; i < p.count; i++) { const s = score(v.fromBufferAttribute(p, i)); if (s > top) { top = s; best.copy(v) } }
  return best
}

function build(): Rig | null {
  const made = MOVED.map(id => meshes.get(id)?.geometry.uuid).join()
  if (rig?.made === made) return rig
  const [drum, malleus, incus, stapes] = MOVED.map(pointsOf)
  if (!drum || !malleus || !incus || !stapes) return null
  const tip = farthest(malleus, v => -v.dot(UP)), top = farthest(malleus, v => v.dot(UP))
  const high = tip.dot(UP) + 0.75 * (top.dot(UP) - tip.dot(UP))
  const pivot = mean(malleus, v => v.dot(UP) > high)                  // the head of the malleus
  const inward = mean(stapes).sub(mean(drum)).normalize()
  const handle = tip.clone().sub(pivot)
  const axis = handle.clone().cross(inward).normalize()
  const middle = mean(incus), joint = farthest(stapes, v => -v.distanceTo(middle))
  const piston = mean(stapes).sub(joint).normalize()
  // Weight of each point of the eardrum: 1 at the tip of the malleus, 0 at the rim.
  const across = new THREE.Vector3().crossVectors(inward, UP).normalize(), down = new THREE.Vector3().crossVectors(across, inward)
  const flat = (v: THREE.Vector3) => { const d = v.clone().sub(tip); return [Math.hypot(d.dot(across), d.dot(down)), Math.atan2(d.dot(across), d.dot(down))] as const }
  const BINS = 48, rim = new Float32Array(BINS), v = new THREE.Vector3(), bin = (a: number) => Math.min(BINS - 1, Math.floor((a / Math.PI + 1) / 2 * BINS))
  for (let i = 0; i < drum.count; i++) { const [r, a] = flat(v.fromBufferAttribute(drum, i)), b = bin(a); rim[b] = Math.max(rim[b]!, r) }
  const weight = new Float32Array(drum.count)
  for (let i = 0; i < drum.count; i++) {
    const [r, a] = flat(v.fromBufferAttribute(drum, i)), at = (a / Math.PI + 1) / 2 * BINS - 0.5, b = Math.floor(at)
    const edge = THREE.MathUtils.lerp(rim[(b + BINS) % BINS]!, rim[(b + 1) % BINS]!, at - b)
    weight[i] = Math.cos(Math.min(1, r / edge) * Math.PI / 2)
  }
  meshes.get('tympanic_membrane')!.geometry.setAttribute('pushed', new THREE.BufferAttribute(weight, 1))
  return rig = { pivot, axis, angle: PUSH / handle.length(), tip, joint, piston, made }
}

const turn = new THREE.Quaternion(), still = new THREE.Quaternion()
const shift = (r: Rig, at: THREE.Vector3) => at.clone().sub(r.pivot).applyQuaternion(turn).add(r.pivot).sub(at)

/** Is the model itself moving, or held in a moved position? */
export const inMotion = () => { const s = useEar.getState(); return !!stepOf(s)?.motion && !s.exploded && !s.measuring }

/** Sets the four parts for this moment. Called once per drawn frame. */
export function poseAll() {
  const r = inMotion() ? build() : null
  turn.copy(still)
  if (r) turn.setFromAxisAngle(r.axis, r.angle * swing())
  drumPush.value.copy(r ? shift(r, r.tip) : new THREE.Vector3())
  return r && { turn, block: r.pivot.clone().sub(r.pivot.clone().applyQuaternion(turn)), stapes: r.piston.clone().multiplyScalar(shift(r, r.joint).dot(r.piston)) }
}
export type Pose = ReturnType<typeof poseAll>

/** Adds the eardrum's own bend to a material. */
export function bend(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.uniforms.push = drumPush
  shader.vertexShader = `attribute float pushed; uniform vec3 push;\n${shader.vertexShader}`
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n  transformed += push * pushed;')
}

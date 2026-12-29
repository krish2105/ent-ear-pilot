import * as THREE from 'three'
import { beforeAll, expect, test, vi } from 'vitest'

// Test shapes only. The app moves the real scans.
vi.stubGlobal('matchMedia', () => ({ matches: true }))
vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
const { useEar } = await import('../../src/state/store')
const { meshes, UP } = await import('../../src/engine/scene')
const { drumPush, poseAll } = await import('../../src/engine/motion')

const inward = new THREE.Vector3(0, 0, 1).cross(UP).normalize()
beforeAll(() => {
  const put = (id: string, geometry: THREE.BufferGeometry, at: THREE.Vector3) => {
    geometry.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), UP)).translate(at.x, at.y, at.z)
    meshes.set(id, new THREE.Mesh(geometry))
  }
  const face = new THREE.CircleGeometry(4, 40, 0, Math.PI * 2)
  const across = new THREE.Vector3().crossVectors(UP, inward)
  face.applyMatrix4(new THREE.Matrix4().makeBasis(across, UP, inward))
  meshes.set('tympanic_membrane', new THREE.Mesh(face))
  put('malleus', new THREE.BoxGeometry(0.6, 6, 0.6, 1, 24, 1), UP.clone().multiplyScalar(3).addScaledVector(inward, 0.4))
  put('incus', new THREE.BoxGeometry(0.6, 5, 0.6), UP.clone().multiplyScalar(3.5).addScaledVector(inward, 2))
  put('stapes', new THREE.BoxGeometry(1, 1, 1, 6, 6, 6), UP.clone().multiplyScalar(1).addScaledVector(inward, 4.5))
})

const openMotion = () => { useEar.getState().openLesson('L5'); useEar.getState().toStep(1); useEar.getState().setMoving(true) }

test('the eardrum moves in its middle and is still at its rim', () => {
  openMotion()
  expect(poseAll()).toBeTruthy()
  const { geometry } = meshes.get('tympanic_membrane')!, p = geometry.attributes.position!, w = geometry.attributes.pushed!
  expect(drumPush.value.length()).toBeGreaterThan(0.3)
  let most = 0
  for (let i = 0; i < p.count; i++) {
    const r = new THREE.Vector3().fromBufferAttribute(p as THREE.BufferAttribute, i).length()
    if (r > 3.99) expect(w.getX(i)).toBeLessThan(0.02)
    most = Math.max(most, w.getX(i))
  }
  expect(most).toBeGreaterThan(0.9)
})

test('malleus and incus turn as one block, the stapes only slides', () => {
  openMotion()
  const pose = poseAll()!
  expect(pose.turn.angleTo(new THREE.Quaternion())).toBeGreaterThan(0.02)
  expect(pose.stapes.length()).toBeGreaterThan(0)
  expect(pose.stapes.length()).toBeLessThan(drumPush.value.length())
})

test('no movement at rest, outside its lesson, in the spread view or while measuring', () => {
  const still = () => { const pose = poseAll(); return !pose || (pose.stapes.length() < 1e-9 && drumPush.value.length() < 1e-9) }
  openMotion(); useEar.getState().setMoving(false); expect(still()).toBe(true)
  openMotion(); useEar.getState().setExploded(true); expect(useEar.getState().moving).toBe(false); expect(still()).toBe(true)
  openMotion(); useEar.getState().setMeasuring(true); expect(useEar.getState().moving).toBe(false); expect(still()).toBe(true)
  openMotion(); useEar.getState().openLesson(null); expect(still()).toBe(true)
})

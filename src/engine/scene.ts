// Shared handles to what is on the stage. Labels, camera and tools read from here.
import * as THREE from 'three'
import { useEar, type Axis } from '../state/store'

export const meshes = new Map<string, THREE.Mesh>()      // structure ID -> mesh
export const spread = { value: 0 }                       // 0 = true positions, 1 = displaced view

/** Up on the screen runs from the malleus handle to its head. A viewing choice, not a verified direction. */
export const UP = new THREE.Vector3(0.94, 0.09, -0.34).normalize()
const OUT = new THREE.Vector3(-0.36, 0.53, -0.77)        // along the ear canal
OUT.addScaledVector(UP, -OUT.dot(UP)).normalize()
const SIDE = new THREE.Vector3().crossVectors(UP, OUT).normalize()
const mix = (o: number, s: number, u: number) =>
  new THREE.Vector3().addScaledVector(OUT, o).addScaledVector(SIDE, s).addScaledVector(UP, u).normalize()

export const START_VIEW = mix(0.55, 0.8, 0.25)
/** Numbered, not named, until a person confirms the orientation. */
export const VIEWS = [mix(1, 0, 0), mix(0, 1, 0), mix(-1, 0, 0), mix(0, -1, 0), mix(0.05, 0, 1), mix(0.05, 0, -1)]

/** Box around the visible structures at their true positions. */
export function boxOf(ids: string[], displaced = false): THREE.Box3 {
  const box = new THREE.Box3()
  for (const id of ids) {
    const mesh = meshes.get(id)
    if (!mesh?.geometry.boundingBox) continue
    const own = mesh.geometry.boundingBox.clone()
    if (displaced) own.translate(mesh.position)
    box.union(own)
  }
  return box
}

export function planesFrom(clip: ReturnType<typeof useEar.getState>['clip']): THREE.Plane[] {
  return (['x', 'y', 'z'] as Axis[]).filter(a => clip[a].on).map(a => {
    const side = clip[a].flip ? 1 : -1
    const normal = new THREE.Vector3(a === 'x' ? side : 0, a === 'y' ? side : 0, a === 'z' ? side : 0)
    return new THREE.Plane(normal, -side * clip[a].at)
  })
}

export const isCutAway = (point: THREE.Vector3, planes: THREE.Plane[]) => planes.some(p => p.distanceToPoint(point) < 0)

/** The part of the window that no panel covers, in CSS pixels. */
export function freeArea(width: number, height: number) {
  const edge = (name: string) => document.querySelector(`[data-area="${name}"]`)?.getBoundingClientRect()
  const area = { left: 24, right: width - 24, top: 24, bottom: height - 24 }
  const list = edge('list'), about = edge('about'), tools = edge('tools'), status = edge('status'), aside = edge('aside')
  const phone = window.innerWidth < 760
  if (list && !phone) area.left = list.right + 20
  if (!list && about && !phone) area.left = about.right + 20        // classroom: words left, model right
  if (aside && !phone) area.right = aside.left - 20
  if (status && !(aside && !phone)) area.top = Math.max(area.top, status.bottom + 12)
  if (tools && !phone) area.bottom = Math.min(area.bottom, tools.top - 16)
  return { ...area, phone, leftBottom: about && !phone ? Math.min(area.bottom, about.top - 24) : area.bottom }
}

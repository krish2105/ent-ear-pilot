import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef, type ComponentRef } from 'react'
import * as THREE from 'three'
import { reducedMotion, useEar } from '../state/store'
import { clearestView } from './anchors'
import { boxOf, freeArea, spread, START_VIEW, VIEWS } from './scene'

const GLIDE = 600   // ms
type Glide = { from: THREE.Vector3; to: THREE.Vector3; fromDir: THREE.Vector3; toDir: THREE.Vector3; fromFar: number; toFar: number; began: number }
const ease = (t: number) => t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2

export function CameraRig() {
  const { camera, size, invalidate, gl } = useThree()
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const glide = useRef<Glide | null>(null)
  const move = useEar(s => s.move)
  const exploded = useEar(s => s.exploded)
  const visible = useEar(s => s.visible)
  const loaded = useEar(s => s.loaded)
  const failed = useEar(s => s.failed)
  const classroom = useEar(s => s.classroom)
  const lens = camera as THREE.PerspectiveCamera
  const shown = Object.keys(visible).filter(id => visible[id])
  const ready = shown.every(id => loaded[id] || failed[id])
  const done = useRef(-1)
  const framed = useRef(0)          // size of what the camera was last set up for

  // Keep the model in the middle of the part of the window that no panel covers.
  useEffect(() => {
    const area = freeArea(size.width, size.height)
    lens.setViewOffset(size.width, size.height, size.width / 2 - (area.left + area.right) / 2,
      size.height / 2 - (area.top + area.bottom) / 2, size.width, size.height)
    lens.updateProjectionMatrix()
    invalidate()
  }, [lens, size, invalidate, classroom, move])

  const frame = (box: THREE.Box3, dir: THREE.Vector3, tightness: number, jump: boolean) => {
    const centre = box.getCenter(new THREE.Vector3())
    const radius = box.getSize(new THREE.Vector3()).length() / 2
    framed.current = radius
    const area = freeArea(size.width, size.height)
    const share = Math.min(area.bottom - area.top, (area.right - area.left) * 0.82) / size.height
    const far = radius / Math.tan(THREE.MathUtils.degToRad(lens.fov / 2)) / share / tightness
    const target = controls.current!.target
    const offset = camera.position.clone().sub(target)
    glide.current = { from: target.clone(), to: centre, fromDir: offset.clone().normalize(), toDir: dir.clone().normalize(),
      fromFar: offset.length(), toFar: far, began: jump || reducedMotion() ? -Infinity : performance.now() }
    invalidate()
  }

  useEffect(() => {
    if (!ready || done.current === move.serial || !controls.current) return
    const first = done.current === -1
    done.current = move.serial
    const { request } = move
    const all = boxOf(shown, exploded)
    if (all.isEmpty()) return
    const now = camera.position.clone().sub(controls.current.target)
    if (request.kind === 'start') frame(all, START_VIEW, 1.42, first)
    if (request.kind === 'view') frame(all, VIEWS[request.view]!, 1.42, false)
    if (request.kind === 'focus') {
      const box = boxOf([request.id], exploded)
      if (!box.isEmpty()) frame(box, clearestView(gl, [request.id], now, camera.up), 0.62, false)
    }
    if (request.kind === 'group') {
      const box = boxOf(request.ids, exploded)
      // Always judged from the start view, so a step looks the same however one arrives at it.
      if (!box.isEmpty()) frame(box, clearestView(gl, request.ids, START_VIEW, camera.up), 0.95, false)
    }
  })

  // Showing the whole bone, or a single ossicle, changes the size a lot. Step back or closer, same direction.
  useEffect(() => {
    if (!ready || done.current !== move.serial || !controls.current || move.request.kind === 'group') return
    const all = boxOf(shown, exploded)
    if (all.isEmpty()) return
    const ratio = all.getSize(new THREE.Vector3()).length() / 2 / framed.current
    if (ratio > 1.2 || ratio < 0.8) frame(all, camera.position.clone().sub(controls.current.target), 1.42, false)
  }, [visible, ready])   // eslint-disable-line

  useEffect(() => {
    const box = boxOf(shown)
    if (!box.isEmpty()) useEar.setState({ bounds: { min: box.min.toArray(), max: box.max.toArray() } })
  }, [visible, loaded])   // eslint-disable-line

  useFrame(() => {
    const goal = exploded ? 1 : 0
    if (spread.value !== goal) {
      const next = reducedMotion() ? goal : spread.value + Math.sign(goal - spread.value) * 0.05
      spread.value = Math.abs(next - goal) < 0.051 ? goal : next
      invalidate()
    }
    const g = glide.current
    if (!g || !controls.current) return
    const t = Math.min(1, (performance.now() - g.began) / GLIDE), k = ease(t)
    controls.current.target.lerpVectors(g.from, g.to, k)
    const turn = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(g.fromDir, g.toDir), k)
    const far = THREE.MathUtils.lerp(g.fromFar, g.toFar, k)
    camera.position.copy(controls.current.target).addScaledVector(g.fromDir.clone().applyQuaternion(turn), far)
    controls.current.update()
    if (t >= 1) glide.current = null
    invalidate()
  }, -2)

  // Arrow keys turn the model while the stage has focus. Plus and minus zoom.
  useEffect(() => {
    const stage = gl.domElement.closest<HTMLElement>('[data-stage]')
    const press = (event: KeyboardEvent) => {
      const c = controls.current
      if (!c || event.metaKey || event.ctrlKey || event.altKey) return
      const step = Math.PI / 24
      const turns: Record<string, [number, number]> = {
        ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }
      const zoom = event.key === '+' || event.key === '=' ? 0.9 : event.key === '-' ? 1.1 : 1
      const turn = turns[event.key]
      if (!turn && zoom === 1) return
      event.preventDefault()
      glide.current = null
      const level = new THREE.Quaternion().setFromUnitVectors(camera.up, new THREE.Vector3(0, 1, 0))
      const ball = new THREE.Spherical().setFromVector3(camera.position.clone().sub(c.target).applyQuaternion(level))
      ball.theta += turn?.[0] ?? 0
      ball.phi = THREE.MathUtils.clamp(ball.phi + (turn?.[1] ?? 0), 0.05, Math.PI - 0.05)
      ball.radius = THREE.MathUtils.clamp(ball.radius * zoom, 4, 400)
      camera.position.setFromSpherical(ball).applyQuaternion(level.invert()).add(c.target)
      c.update()
      invalidate()
    }
    stage?.addEventListener('keydown', press)
    return () => stage?.removeEventListener('keydown', press)
  }, [camera, gl, invalidate])

  return <OrbitControls ref={controls} makeDefault minDistance={4} maxDistance={400} enableDamping={!reducedMotion()}
    dampingFactor={0.12} onStart={() => { glide.current = null }} />
}

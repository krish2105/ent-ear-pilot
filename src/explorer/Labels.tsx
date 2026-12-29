import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import * as THREE from 'three'
import { create } from 'zustand'
import { findAnchors, type Survey } from '../engine/anchors'
import { freeArea } from '../engine/scene'
import { byId } from '../registry'
import { distance, useEar } from '../state/store'
import { placeLabels } from './layout'

const useSurvey = create<Survey & { serial: number }>()(() => ({ found: [], left: 0.3, right: 0.7, serial: 0 }))
let view: { camera: THREE.Camera; width: number; height: number } | null = null
const LABEL_WIDTH = 136
const surveyed = new THREE.Vector3(), looking = new THREE.Vector3()
const STALE = 0.15          // radians. Past this, something may have moved in front of a labelled point.

const toScreen = (point: THREE.Vector3) => {
  const flat = point.clone().project(view!.camera)
  return { x: (flat.x + 1) / 2 * view!.width, y: (1 - flat.y) / 2 * view!.height }
}

/** Moves labels and lines to follow the camera. Writes to the page directly, once per drawn frame. */
function place() {
  const layer = document.querySelector<HTMLElement>('[data-labels]')
  if (!layer || !view) return
  layer.toggleAttribute('data-stale', view.camera.getWorldDirection(looking).angleTo(surveyed) > STALE)
  const { width, height } = view, survey = useSurvey.getState(), area = freeArea(width, height)
  const tag = (id: string) => layer.querySelector<HTMLElement>(`button[data-label="${id}"]`)
  const list = survey.found.filter(f => tag(f.id)).map(f => ({ id: f.id, ...toScreen(f.point), height: tag(f.id)!.offsetHeight }))
  const left = Math.max(area.left + LABEL_WIDTH, survey.left * width - 40)
  const right = Math.min(area.right - LABEL_WIDTH, survey.right * width + 40)
  const about = document.querySelector('[data-area="about"]')?.getBoundingClientRect()
  const aboveText = about && left - LABEL_WIDTH < about.right + 16
  const spots = placeLabels(list, {
    left, right, top: area.top, bottom: aboveText ? area.leftBottom : area.bottom, rightTop: area.top, rightBottom: area.bottom })
  const over = { left: left > survey.left * width - 20, right: right < survey.right * width + 20 }
  for (const spot of spots) {
    const dot = list.find(l => l.id === spot.id)!, element = tag(spot.id)!
    const side = spot.side === 'left' ? -1 : 1, start = side < 0 ? left + 8 : right - 8
    element.style.transform = side < 0
      ? `translate(${left}px, ${spot.y}px) translate(-100%, -50%)` : `translate(${right}px, ${spot.y}px) translate(0, -50%)`
    element.classList.toggle('over', over[spot.side])
    element.style.textAlign = side < 0 ? 'right' : 'left'
    layer.querySelector(`path[data-line="${spot.id}"]`)?.setAttribute('d', `M${start} ${spot.y}h${side * -20}L${dot.x} ${dot.y}`)
    const circle = layer.querySelector(`circle[data-dot="${spot.id}"]`)
    circle?.setAttribute('cx', dot.x.toFixed(3))
    circle?.setAttribute('cy', dot.y.toFixed(3))
  }
  const points = useEar.getState().points.map(p => toScreen(new THREE.Vector3(...p)))
  layer.querySelectorAll('[data-measure-dot]').forEach((dot, i) => {
    dot.setAttribute('cx', String(points[i]?.x ?? -50))
    dot.setAttribute('cy', String(points[i]?.y ?? -50))
  })
  const [a, b] = points, length = layer.querySelector<HTMLElement>('[data-measure]')
  if (a && b) {
    layer.querySelector('[data-measure-line]')?.setAttribute('d', `M${a.x} ${a.y}L${b.x} ${b.y}`)
    if (length) length.style.transform = `translate(${(a.x + b.x) / 2}px, ${(a.y + b.y) / 2 - 22}px) translate(-50%, -50%)`
  }
}

/** Lives inside the canvas: looks again for good label points whenever the picture comes to rest. */
export function LabelTracker() {
  const { gl, camera, size, invalidate } = useThree()
  const timer = useRef(0), last = useRef('')
  const settle = () => {
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      view = { camera, width: size.width, height: size.height }
      camera.getWorldDirection(surveyed)
      useSurvey.setState(s => ({ ...findAnchors(gl, camera, size.width, size.height), serial: s.serial + 1 }))
      invalidate()
    }, 140)
  }
  const { visible, ghost, clip, exploded, loaded, classroom, selected } = useEar()
  useEffect(settle, [visible, ghost, clip, exploded, loaded, classroom, selected, size])   // eslint-disable-line
  useEffect(() => () => clearTimeout(timer.current), [])
  useFrame(() => {
    view = { camera, width: size.width, height: size.height }
    camera.updateMatrixWorld()
    place()
    const now = camera.matrixWorld.elements.map(n => n.toFixed(3)).join() + camera.projectionMatrix.elements[0]
    if (now !== last.current) { last.current = now; settle() }
  }, -1)
  return null
}

/** Lives outside the canvas: real buttons, so labels can be read, tabbed to and pressed. */
export function Labels() {
  const { found, serial } = useSurvey()
  const on = useEar(s => s.labels), selected = useEar(s => s.selected), select = useEar(s => s.select)
  const classroom = useEar(s => s.classroom), visible = useEar(s => s.visible), context = useEar(s => s.context)
  const points = useEar(s => s.points), tags = useEar(s => s.tags), answerWith = useEar(s => s.answerWith)
  const phone = window.innerWidth < 760
  const shown = found.filter(f => tags ? visible[f.id] && f.id in tags && (!phone || f.id === selected) : visible[f.id] && !(context.includes(f.id) && f.id !== selected) && ((on && !classroom && !phone) || f.id === selected))
  useLayoutEffect(place)
  return (
    <div className="labels" data-labels data-serial={serial}>
      <svg aria-hidden="true">
        {shown.map(f => (
          <g key={f.id} className={f.id === selected ? 'on' : f.id !== selected && selected ? 'other' : ''}>
            <path data-line={f.id} /><circle data-dot={f.id} r={f.id === selected ? 5.5 : 4} cx="-50" />
          </g>
        ))}
        {points.length === 2 && <path data-measure-line className="measure" />}
        {points.map((_, i) => <circle key={i} data-measure-dot className="measure" r="5" cx="-50" />)}
      </svg>
      {shown.map(f => (
        <button key={f.id} data-label={f.id} className={f.id === selected ? 'on' : ''} tabIndex={-1} onClick={() => (answerWith ?? select)(f.id)}>
          {(tags?.[f.id] ?? byId[f.id]!.label).replace('CN VII', 'CN\u00a0VII')}
        </button>
      ))}
      {points.length === 2 && <output data-measure>{distance(points[0]!, points[1]!).toFixed(1)} mm</output>}
    </div>
  )
}

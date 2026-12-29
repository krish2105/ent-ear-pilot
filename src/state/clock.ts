// One clock for the moving model and the moving drawings, so they stay in step.
import { useEffect, useState } from 'react'
import { reducedMotion, useEar } from './store'

const TURNS = 0.55          // movements in a second, slow enough to follow by eye
let sum = 0, since = 0, running = false

/** Seconds of play so far. Stands still while paused. */
export const seconds = () => sum + (running ? (performance.now() - since) / 1000 : 0)

useEar.subscribe(s => {
  if (s.moving === running) return
  sum = seconds()
  since = performance.now()
  running = s.moving
  if (!s.moving && !s.lesson) sum = 0
})

/** -1 to 1. With reduced motion there is no movement, only a resting and a moved position. */
export const swing = () => reducedMotion() ? (useEar.getState().moving ? 1 : 0) : Math.sin(seconds() * TURNS * 2 * Math.PI)

/** Redraws a 2D drawing while it plays. */
export function usePlay(): { time: number; swing: number } {
  const moving = useEar(s => s.moving)
  const [, redraw] = useState(0)
  useEffect(() => {
    if (!moving || reducedMotion()) return
    let frame = requestAnimationFrame(function next() {
      redraw(n => n + 1)
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [moving])
  return { time: reducedMotion() ? 0 : seconds() * TURNS, swing: swing() }
}

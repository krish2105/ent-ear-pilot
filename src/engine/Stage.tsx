import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing'
import { ToneMappingMode } from 'postprocessing'
import { useEffect } from 'react'
import { LabelTracker } from '../explorer/Labels'
import { available, type Manifest } from '../registry'
import { reducedMotion, stepOf, useEar } from '../state/store'
import { CameraRig } from './CameraRig'
import { Lights } from './Lights'
import { UP } from './scene'
import { Structure } from './Structure'

function Effects() {
  const study = useEar(s => s.look === 'study')
  const { gl, invalidate } = useThree()
  const dark = useEar(s => s.theme === 'dark')
  useEffect(() => { gl.toneMappingExposure = study ? 1 : dark ? 0.8 : 0.95; invalidate() }, [gl, study, dark, invalidate])
  return (
    <EffectComposer multisampling={4}>
      <N8AO aoRadius={1.6} distanceFalloff={0.6} intensity={study ? 0.8 : 1.8} quality="medium" />
      <ToneMapping key={String(study)} mode={study ? ToneMappingMode.NEUTRAL : ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  )
}

/** Asks for new pictures while the model moves, and for one more when it stops. */
function Play() {
  const { invalidate } = useThree()
  const playing = useEar(s => s.moving && !!stepOf(s)?.motion), at = useEar(s => s.at), lesson = useEar(s => s.lesson)
  useEffect(() => invalidate(), [playing, at, lesson, invalidate])
  useFrame(() => { if (playing && !reducedMotion()) invalidate() })
  return null
}

export default function Stage({ manifest }: { manifest: Manifest }) {
  return (
    <Canvas frameloop="demand" dpr={[1, 2]} shadows="percentage" flat
      camera={{ fov: 30, near: 1, far: 600, position: [40, 10, -40], up: UP.toArray() }}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      onCreated={({ gl }) => { gl.localClippingEnabled = true }}
      onPointerMissed={() => { const s = useEar.getState(); if (!s.measuring) s.select(null) }}>
      <Lights />
      {available.map(s => <Structure key={s.id} id={s.id} manifest={manifest} />)}
      <Play />
      <CameraRig />
      <LabelTracker />
      <Effects />
    </Canvas>
  )
}

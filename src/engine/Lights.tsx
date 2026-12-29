import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { useEar } from '../state/store'

type Lamp = { colour: string; power: number; at: [number, number, number]; shadow?: boolean }
// Lamps travel with the camera, like a lamp on the surgeon's head, so no view is ever unlit.
const LAMPS: Record<string, Lamp[]> = {
  'specimen-dark': [
    { colour: '#ffe9cf', power: 3.4, at: [-0.55, 0.75, 0.75], shadow: true },   // warm theatre lamp
    { colour: '#a9d6cc', power: 2.0, at: [0.9, 0.25, -0.75] },                  // drape-coloured edge light
    { colour: '#ffc9a0', power: 0.5, at: [-0.8, -0.7, -0.4] },
  ],
  'specimen-light': [
    { colour: '#fff4e6', power: 3.0, at: [-0.55, 0.75, 0.75], shadow: true },
    { colour: '#ffffff', power: 0.8, at: [0.9, 0.1, 0.3] },
    { colour: '#ffffff', power: 0, at: [-0.8, -0.7, -0.4] },
  ],
  study: [
    { colour: '#ffffff', power: 1.7, at: [-0.4, 0.7, 0.9] },
    { colour: '#ffffff', power: 0.8, at: [0.9, 0.1, 0.5] },
    { colour: '#ffffff', power: 0.4, at: [0, -0.9, 0.3] },
  ],
}

export function Lights() {
  const { gl, scene, camera } = useThree()
  const theme = useEar(s => s.theme), look = useEar(s => s.look), bounds = useEar(s => s.bounds)
  const lamps = LAMPS[look === 'study' ? 'study' : `specimen-${theme}`]!
  const lights = useRef<(THREE.DirectionalLight | null)[]>([])

  useEffect(() => {
    const maker = new THREE.PMREMGenerator(gl)
    const room = maker.fromScene(new RoomEnvironment(), 0.04)
    scene.environment = room.texture
    maker.dispose()
    return () => { scene.environment = null; room.dispose() }
  }, [gl, scene])
  useEffect(() => {
    scene.environmentIntensity = look === 'study' ? 0.75 : theme === 'dark' ? 0.16 : 0.42
  }, [scene, look, theme])
  useEffect(() => {
    const reach = new THREE.Vector3(...bounds.max).distanceTo(new THREE.Vector3(...bounds.min)) / 2 + 1
    const shadow = lights.current[0]!.shadow
    Object.assign(shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 1, far: 140 + reach })
    shadow.camera.updateProjectionMatrix()
  }, [bounds])

  useFrame(() => {
    const centre = new THREE.Vector3(...bounds.min).add(new THREE.Vector3(...bounds.max)).multiplyScalar(0.5)
    lights.current.forEach((light, i) => {
      if (!light) return
      light.position.set(...lamps[i]!.at).normalize().multiplyScalar(70).applyQuaternion(camera.quaternion).add(centre)
      light.target.position.copy(centre)
      light.target.updateMatrixWorld()
    })
  }, -1)

  return lamps.map((lamp, i) => (
    <directionalLight key={i} ref={l => { lights.current[i] = l }} color={lamp.colour} intensity={lamp.power}
      castShadow={!!lamp.shadow} shadow-mapSize={[2048, 2048]} shadow-normalBias={0.05} shadow-radius={4} />
  ))
}

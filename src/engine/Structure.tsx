import { useFrame, useLoader, useThree, type ThreeEvent } from '@react-three/fiber'
import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { byId, type Manifest } from '../registry'
import { useEar } from '../state/store'
import { bend, MOVED, poseAll } from './motion'
import { isCutAway, meshes, planesFrom, spread } from './scene'

const SPREAD_CENTRE = new THREE.Vector3(-4.7, -3.6, 5.4)   // centre of the stapes in scene millimetres
const NO_SPECIMEN_COLOUR = new Set(['temporal_bone', 'external_auditory_canal'])
/** The canal model is a cast of an air space, so it is always see-through. */
const AIR_SPACE = 'external_auditory_canal'

/** Mean colour of the surface, used to paint the sawn face of a cut structure. */
function averageColour(geometry: THREE.BufferGeometry, map: THREE.Texture | null): THREE.Color | null {
  const uv = geometry.attributes.uv
  if (map?.image && uv) {
    const size = 256
    const pen = Object.assign(document.createElement('canvas'), { width: size, height: size }).getContext('2d', { willReadFrequently: true })
    if (!pen) return null
    pen.drawImage(map.image as CanvasImageSource, 0, 0, size, size)
    const { data } = pen.getImageData(0, 0, size, size), sum = [0, 0, 0], one = new THREE.Color()
    // Only the places the surface really uses. The rest of the picture is empty.
    const spot = (n: number) => Math.min(size - 1, Math.max(0, Math.floor(n * size)))
    for (let i = 0; i < uv.count; i++) {
      const at = (spot(uv.getY(i)) * size + spot(uv.getX(i))) * 4
      one.setRGB(data[at]! / 255, data[at + 1]! / 255, data[at + 2]! / 255, THREE.SRGBColorSpace)
      sum[0]! += one.r; sum[1]! += one.g; sum[2]! += one.b
    }
    return new THREE.Color(sum[0]! / uv.count, sum[1]! / uv.count, sum[2]! / uv.count)
  }
  const colours = geometry.attributes.color
  if (!colours) return null
  const sum = [0, 0, 0]
  for (let i = 0; i < colours.count; i += 7) { sum[0]! += colours.getX(i); sum[1]! += colours.getY(i); sum[2]! += colours.getZ(i) }
  const n = Math.ceil(colours.count / 7)
  return new THREE.Color(sum[0]! / n, sum[1]! / n, sum[2]! / n)
}

function Model({ id, url }: { id: string; url: string }) {
  const gltf = useLoader(GLTFLoader, url)
  const { geometry, map, offset, cutColour } = useMemo(() => {
    let found: THREE.Mesh | undefined
    gltf.scene.updateMatrixWorld(true)
    gltf.scene.traverse(o => { if (o instanceof THREE.Mesh) found ??= o })
    if (!found) throw new Error(`${url} holds no mesh`)
    const geometry = (found.geometry as THREE.BufferGeometry).clone().applyMatrix4(found.matrixWorld)
    geometry.computeBoundingBox()
    const away = geometry.boundingBox!.getCenter(new THREE.Vector3()).sub(SPREAD_CENTRE)
    return {
      geometry, map: (found.material as THREE.MeshStandardMaterial).map,
      offset: away.length() > 0.01 ? away.multiplyScalar(1.1) : away,
      cutColour: averageColour(geometry, (found.material as THREE.MeshStandardMaterial).map) ?? new THREE.Color(byId[id]!.study_colour!),
    }
  }, [gltf, id, url])

  const mesh = useRef<THREE.Mesh>(null)
  const shell = useRef<THREE.Mesh>(null)
  const inside = useRef<THREE.Mesh>(null)
  const invalidate = useThree(s => s.invalidate)
  const visible = useEar(s => !!s.visible[id])
  const selected = useEar(s => s.selected === id)
  const ghost = useEar(s => !!s.ghost[id]) || id === AIR_SPACE
  const faint = useEar(s => s.context.includes(id))
  const drum = id === 'tympanic_membrane'
  const study = useEar(s => s.look === 'study')
  const paper = useEar(s => s.theme === 'light')
  const clip = useEar(s => s.clip)
  const planes = useMemo(() => planesFrom(clip), [clip])

  useLayoutEffect(() => {
    if (id === 'tympanic_membrane' && !geometry.attributes.pushed) {
      geometry.setAttribute('pushed', new THREE.BufferAttribute(new Float32Array(geometry.attributes.position!.count), 1))
    }
    meshes.set(id, mesh.current!)
    useEar.setState(s => ({ loaded: { ...s.loaded, [id]: true } }))
    return () => {
      meshes.delete(id)
      geometry.dispose()
      useEar.setState(s => ({ loaded: { ...s.loaded, [id]: false } }))
    }
  }, [id, geometry])
  useEffect(() => invalidate())

  useFrame(() => {
    const pose = MOVED.includes(id) ? poseAll() : null
    for (const m of [mesh, shell, inside]) {
      if (!m.current) continue
      m.current.position.copy(offset).multiplyScalar(spread.value)
      if (id === 'stapes' && pose) m.current.position.add(pose.stapes)
      if (id !== 'malleus' && id !== 'incus') continue
      if (pose) m.current.position.add(pose.block)
      if (pose) m.current.quaternion.copy(pose.turn)
      else m.current.quaternion.identity()
    }
  })

  const pick = (event: ThreeEvent<MouseEvent>) => {
    if (event.delta > 4) return
    const state = useEar.getState(), cuts = planesFrom(state.clip)
    // The first surface that is really drawn there. See-through parts give way to what is behind them.
    const seen = event.intersections.filter(hit => hit.object.userData.id && !isCutAway(hit.point, cuts))
    const solid = seen.find(hit => !hit.object.userData.ghost) ?? seen[0]
    event.stopPropagation()
    if (!solid) return
    if (state.measuring) state.addPoint(solid.point.toArray())
    else (state.answerWith ?? state.select)(solid.object.userData.id as string)
  }

  const plain = study || NO_SPECIMEN_COLOUR.has(id)
  const bone = id === 'temporal_bone'
  // On the light stage a see-through part would shine white and vanish, so it is drawn darker and without gloss.
  const dull = ghost && paper
  const colour = new THREE.Color(plain ? byId[id]!.study_colour! : '#ffffff').multiplyScalar(dull ? 0.22 : 1)
  return (
    <group visible={visible}>
      <mesh ref={mesh} geometry={geometry} userData={{ id, ghost }} castShadow={!ghost} receiveShadow={!ghost}
        renderOrder={ghost ? 2 : 0} onClick={visible ? pick : undefined}>
        <meshPhysicalMaterial key={`${ghost}-${plain}-${study}`} color={colour} map={plain ? null : map}
          vertexColors={!plain && !!geometry.attributes.color} metalness={0}
          roughness={study ? 0.85 : bone ? 0.9 : 0.5} clearcoat={study || bone || dull ? 0 : 0.7} specularIntensity={dull ? 0.15 : 1} clearcoatRoughness={0.24}
          transparent={ghost} opacity={faint ? 0.1 : ghost ? 0.26 : 1} depthWrite={!ghost} clippingPlanes={planes}
          onBeforeCompile={drum ? bend : undefined} />
      </mesh>
      {planes.length > 0 && !ghost && (           // the inside of a solid, painted flat, reads as a sawn face
        <mesh ref={inside} geometry={geometry}>
          <meshBasicMaterial side={THREE.BackSide} color={study ? byId[id]!.study_colour! : cutColour} clippingPlanes={planes}
            onBeforeCompile={drum ? bentForward : drawnForward} />
        </mesh>
      )}
      {selected && !ghost && !bone && (           // round every air cell of the bone a rim would only be noise
        <mesh ref={shell} geometry={geometry}>
          <Outline planes={planes} drum={drum} />
        </mesh>
      )}
    </group>
  )
}

/** Neighbours touch within about 0.1 mm. Without this, a cut bone and what lies in it flicker through each other. */
function drawnForward(shader: THREE.WebGLProgramParametersWithUniforms) {
  shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
    vec4 nearer = projectionMatrix * (mvPosition + vec4(0.0, 0.0, 0.3, 0.0));
    gl_Position.z = nearer.z / nearer.w * gl_Position.w;`)
}

function bentForward(shader: THREE.WebGLProgramParametersWithUniforms) {
  bend(shader)
  drawnForward(shader)
}

/** A thin rim around the selected structure, about two pixels wide at any distance. */
function Outline({ planes, drum }: { planes: THREE.Plane[]; drum: boolean }) {
  const theme = useEar(s => s.theme)
  const material = useMemo(() => {
    const m = new THREE.MeshBasicMaterial({ side: THREE.BackSide })
    m.onBeforeCompile = shader => {
      if (drum) bend(shader)
      shader.vertexShader = shader.vertexShader.replace('#include <project_vertex>', `
        vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);
        mvPosition.xyz += normalize(normalMatrix * normal) * (-mvPosition.z) * 0.0013;
        gl_Position = projectionMatrix * mvPosition;`)
    }
    m.customProgramCacheKey = () => `outline-${drum}`
    return m
  }, [drum])
  useEffect(() => () => material.dispose(), [material])
  return <primitive object={material} attach="material" clippingPlanes={planes} color={theme === 'dark' ? '#7FD6C3' : '#0F6B5E'} />
}

/** A missing or broken file takes away one structure, not the page. */
class Guard extends Component<{ id: string; children: ReactNode }, { broken: boolean }> {
  state = { broken: false }
  static getDerivedStateFromError() { return { broken: true } }
  componentDidCatch() {
    const { id } = this.props
    useEar.setState(s => ({ failed: { ...s.failed, [id]: true } }))
  }
  render() { return this.state.broken ? null : this.props.children }
}

export function Structure({ id, manifest }: { id: string; manifest: Manifest }) {
  // Hidden structures are fetched when they are first shown, so the first view stays quick.
  const wanted = useRef(false)
  const visible = useEar(s => !!s.visible[id])
  if (visible) wanted.current = true
  if (!wanted.current) return null
  const file = manifest.structures[id]?.lods.medium.file ?? `${id}.missing.glb`
  return <Guard id={id}><Suspense fallback={null}><Model id={id} url={`${import.meta.env.BASE_URL}models/${file}`} /></Suspense></Guard>
}

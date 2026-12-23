import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, MeshBasicMaterial, MeshStandardMaterial } from 'three'
import type { Group, Mesh } from 'three'
import { useFrame } from '@react-three/fiber'
import { useLabStore } from '../store/useLabStore'
import type { Vec3 } from './layout'
import {
  BENCH_TOP_Y,
  DROPPER_POSITION,
  REAGENT_BOTTLES,
  bottlePosition,
  getActiveBeakerPosition,
} from './layout'

const POUR_DURATION = 0.9
const POUR_START = 0.3
const POUR_END = 0.68
const POUR_TILT = -1.88
const MOUTH_LOCAL_Y = 0.196
// World offset of the bottle mouth after the pour tilt around Z.
const MOUTH_OFFSET_X = -MOUTH_LOCAL_Y * Math.sin(POUR_TILT)
const STREAM_LENGTH = 0.055
const DROPLET_COUNT = 4
const MAX_DELTA = 0.05

function getPourOrigin(beakerPos: Vec3): Vec3 {
  return [beakerPos[0] - MOUTH_OFFSET_X + 0.006, beakerPos[1] + 0.21, beakerPos[2]]
}

function ease(u: number): number {
  const t = Math.min(1, Math.max(0, u))
  return t * t * (3 - 2 * t)
}

function liquidColorOf(bottleColor: string | undefined): string {
  if (bottleColor === undefined || bottleColor === '#f8fafc') return '#bae6fd'
  return bottleColor
}

interface ActivePour {
  elapsed: number
  home: Vec3
}

export function PourEffect() {
  const ghostRef = useRef<Group>(null)
  const streamRef = useRef<Mesh>(null)
  const dropletRefs = useRef<Array<Mesh | null>>([])
  const lastSeq = useRef(useLabStore.getState().pourEvent?.seq ?? 0)
  const active = useRef<ActivePour | null>(null)

  const ghostMaterial = useMemo(
    () => new MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.38, metalness: 0.1 }),
    [],
  )
  const streamMaterial = useMemo(
    () =>
      new MeshBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.85,
        depthWrite: false,
      }),
    [],
  )

  useEffect(
    () => () => {
      ghostMaterial.dispose()
      streamMaterial.dispose()
    },
    [ghostMaterial, streamMaterial],
  )

  useFrame((_state, delta) => {
    const event = useLabStore.getState().pourEvent
    if (event !== null && event.seq !== lastSeq.current) {
      lastSeq.current = event.seq
      const spec = REAGENT_BOTTLES.find((bottle) => bottle.id === event.bottleId)
      const beakerPos = getActiveBeakerPosition(useLabStore.getState().beakerOnBurner)
      const home = bottlePosition(event.bottleId) ?? getPourOrigin(beakerPos)
      active.current = { elapsed: 0, home }
      ghostMaterial.color.set(spec?.color ?? '#f8fafc')
      streamMaterial.color.set(liquidColorOf(spec?.color))
    }

    const ghost = ghostRef.current
    const stream = streamRef.current
    if (ghost === null || stream === null) return

    const current = active.current
    if (current === null) {
      ghost.visible = false
      stream.visible = false
      for (const droplet of dropletRefs.current) {
        if (droplet !== null) droplet.visible = false
      }
      return
    }

    current.elapsed += Math.min(delta, MAX_DELTA)
    const t = current.elapsed / POUR_DURATION
    if (t >= 1) {
      active.current = null
      ghost.visible = false
      stream.visible = false
      for (const droplet of dropletRefs.current) {
        if (droplet !== null) droplet.visible = false
      }
      return
    }

    const home = current.home
    const beakerPos = getActiveBeakerPosition(useLabStore.getState().beakerOnBurner)
    const pourOrigin = getPourOrigin(beakerPos)
    const streamX = beakerPos[0] + 0.006
    const streamTopY = beakerPos[1] + 0.15
    ghost.visible = true

    if (t < POUR_START) {
      const u = t / POUR_START
      const e = ease(u)
      ghost.position.set(
        MathUtils.lerp(home[0], pourOrigin[0], e),
        MathUtils.lerp(home[1], pourOrigin[1], e) + Math.sin(Math.PI * u) * 0.04,
        MathUtils.lerp(home[2], pourOrigin[2], e),
      )
      ghost.rotation.z = POUR_TILT * e
    } else if (t < POUR_END) {
      ghost.position.set(
        pourOrigin[0],
        pourOrigin[1] + Math.sin(current.elapsed * 8) * 0.002,
        pourOrigin[2],
      )
      ghost.rotation.z = POUR_TILT + Math.sin(current.elapsed * 14) * 0.02
    } else {
      const u = (t - POUR_END) / (1 - POUR_END)
      const e = ease(u)
      ghost.position.set(
        MathUtils.lerp(pourOrigin[0], home[0], e),
        MathUtils.lerp(pourOrigin[1], home[1], e) + Math.sin(Math.PI * u) * 0.03,
        MathUtils.lerp(pourOrigin[2], home[2], e),
      )
      ghost.rotation.z = POUR_TILT * (1 - e)
    }

    const pouring = t >= POUR_START && t < POUR_END
    stream.visible = pouring
    if (pouring) {
      streamMaterial.opacity = 0.78 + 0.12 * Math.sin(current.elapsed * 35)
      const length = STREAM_LENGTH * (0.9 + 0.1 * Math.sin(current.elapsed * 30))
      stream.scale.y = length
      stream.position.set(streamX, streamTopY - length / 2, beakerPos[2])
      for (let i = 0; i < DROPLET_COUNT; i++) {
        const droplet = dropletRefs.current[i]
        if (droplet === null) continue
        const phase = (current.elapsed * 2.4 + i / DROPLET_COUNT) % 1
        droplet.position.set(
          streamX + Math.sin(i * 2.1 + current.elapsed * 9) * 0.008,
          streamTopY - phase * STREAM_LENGTH,
          beakerPos[2] + Math.cos(i * 1.7 + current.elapsed * 7) * 0.008,
        )
        droplet.scale.setScalar(0.0026 + 0.0012 * Math.sin(Math.PI * phase))
        droplet.visible = true
      }
    } else {
      for (const droplet of dropletRefs.current) {
        if (droplet !== null) droplet.visible = false
      }
    }
  })

  return (
    <>
      <group ref={ghostRef} visible={false}>
        <mesh position={[0, 0.07, 0]} material={ghostMaterial}>
          <cylinderGeometry args={[0.043, 0.046, 0.14, 16]} />
        </mesh>
        <mesh position={[0, 0.152, 0]} material={ghostMaterial}>
          <cylinderGeometry args={[0.022, 0.043, 0.028, 16]} />
        </mesh>
        <mesh position={[0, 0.176, 0]} material={ghostMaterial}>
          <cylinderGeometry args={[0.02, 0.02, 0.022, 12]} />
        </mesh>
        <mesh position={[0, 0.196, 0]} material={ghostMaterial}>
          <cylinderGeometry args={[0.025, 0.025, 0.02, 12]} />
        </mesh>
      </group>

      <mesh
        ref={streamRef}
        visible={false}
        material={streamMaterial}
        position={[0, BENCH_TOP_Y + 0.12, 0]}
      >
        <cylinderGeometry args={[0.0035, 0.0055, 1, 10]} />
      </mesh>

      {Array.from({ length: DROPLET_COUNT }, (_, index) => (
        <mesh
          key={index}
          visible={false}
          material={streamMaterial}
          ref={(node) => {
            dropletRefs.current[index] = node
          }}
        >
          <sphereGeometry args={[1, 8, 6]} />
        </mesh>
      ))}
    </>
  )
}

const DROP_DURATION = 0.55

export function IndicatorDrop() {
  const meshRef = useRef<Mesh>(null)
  const lastSeq = useRef(useLabStore.getState().indicatorSeq)
  const elapsed = useRef(0)
  const active = useRef(false)

  useFrame((_state, delta) => {
    const seq = useLabStore.getState().indicatorSeq
    if (seq !== lastSeq.current) {
      lastSeq.current = seq
      elapsed.current = 0
      active.current = true
    }

    const mesh = meshRef.current
    if (mesh === null) return
    if (!active.current) {
      mesh.visible = false
      return
    }

    elapsed.current += Math.min(delta, MAX_DELTA)
    const t = elapsed.current / DROP_DURATION
    if (t >= 1) {
      active.current = false
      mesh.visible = false
      return
    }

    const e = ease(t)
    const beakerPos = getActiveBeakerPosition(useLabStore.getState().beakerOnBurner)
    mesh.position.set(
      MathUtils.lerp(DROPPER_POSITION[0], beakerPos[0], e),
      MathUtils.lerp(DROPPER_POSITION[1] + 0.1, beakerPos[1] + 0.1, e) + Math.sin(Math.PI * t) * 0.06,
      MathUtils.lerp(DROPPER_POSITION[2], beakerPos[2], e),
    )
    mesh.scale.setScalar(1 - 0.35 * t)
    mesh.visible = true
  })

  return (
    <mesh ref={meshRef} visible={false}>
      <sphereGeometry args={[0.009, 10, 8]} />
      <meshStandardMaterial
        color="#ec4899"
        emissive="#be185d"
        emissiveIntensity={0.5}
        roughness={0.25}
        transparent
        opacity={0.9}
      />
    </mesh>
  )
}

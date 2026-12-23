import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, MathUtils, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import type { Mesh, MeshBasicMaterial, PointLight, Sprite } from 'three'
import { useFrame } from '@react-three/fiber'
import type { GasLevel, SolidPattern } from '../domain/effects'
import { reactionVisual } from '../domain/effects'
import { useLabStore } from '../store/useLabStore'
import { deriveBeakerVisual } from './beakerVisual'
import { getSteamTexture } from './materials'

// Particle caps keep the effects affordable on mid-range Android phones.
export const EFFECT_CAPS = {
  bubbles: 28,
  foam: 14,
  steam: 12,
  precipitate: 24,
} as const

const BUBBLE_COUNT = EFFECT_CAPS.bubbles
const FOAM_COUNT = EFFECT_CAPS.foam
const STEAM_COUNT = EFFECT_CAPS.steam
const PRECIPITATE_COUNT = EFFECT_CAPS.precipitate

const LIQUID_BASE_Y = 0.008
const LIQUID_SURFACE_Y = 0.1
const MAX_FRAME_DELTA = 0.05

function pseudoRandom(index: number, salt: number): number {
  const value = Math.sin(index * 12.9898 + salt * 78.233) * 43758.5453
  return value - Math.floor(value)
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)))
  return t * t * (3 - 2 * t)
}

interface GasConfig {
  duration: number
  count: number
  size: number
  rate: number
}

const GAS_CONFIG: Record<Exclude<GasLevel, 'none'>, GasConfig> = {
  strong: { duration: 4.2, count: 20, size: 0.008, rate: 1.55 },
  steady: { duration: 3.3, count: 15, size: 0.0044, rate: 0.75 },
  fizz: { duration: 3.9, count: BUBBLE_COUNT, size: 0.0023, rate: 1.2 },
}

interface PrecipitateConfig {
  count: number
  duration: number
  size: number
  fallPower: number
  wobble: number
  squeeze: number
}

const PRECIPITATE_CONFIG: Record<Exclude<SolidPattern, 'none'>, PrecipitateConfig> = {
  curdy: { count: 12, duration: 1.7, size: 0.011, fallPower: 1.25, wobble: 0.005, squeeze: 0.45 },
  fine: { count: 22, duration: 2.3, size: 0.0048, fallPower: 1.75, wobble: 0.009, squeeze: 0.3 },
  gel: { count: 16, duration: 1.9, size: 0.0085, fallPower: 1.1, wobble: 0.011, squeeze: 0.65 },
  powder: { count: 20, duration: 1.15, size: 0.0046, fallPower: 2.0, wobble: 0.004, squeeze: 0.25 },
}

function LiquidAndSediment() {
  const contents = useLabStore((state) => state.contents)
  const indicatorAdded = useLabStore((state) => state.indicatorAdded)
  const visual = useMemo(
    () => deriveBeakerVisual(contents, indicatorAdded),
    [contents, indicatorAdded],
  )

  const liquidTarget = visual.liquid
  const targetHeight =
    liquidTarget === null ? 0 : Math.min(0.105, 0.07 + visual.liquidUnits * 0.012)
  const targetLiquidColor = liquidTarget?.color ?? '#bfdbfe'
  const targetLiquidOpacity = liquidTarget?.opacity ?? 0

  const topSolid = visual.solids.length > 0 ? visual.solids[visual.solids.length - 1] : null
  const targetSedimentHeight =
    topSolid === null ? 0 : Math.min(0.052, 0.024 + visual.solids.length * 0.011)
  const targetSedimentColor = topSolid?.color ?? '#94a3b8'
  const isDarkSolid = topSolid?.id === 'cuo'

  const liquidMesh = useRef<Mesh>(null)
  const liquidMat = useRef<MeshPhysicalMaterial>(null)
  const meniscusMesh = useRef<Mesh>(null)
  const meniscusMat = useRef<MeshBasicMaterial>(null)
  const sedimentMesh = useRef<Mesh>(null)
  const sedimentMat = useRef<MeshStandardMaterial>(null)
  const granuleRefs = useRef<Array<Mesh | null>>([])

  const liquidHeight = useRef(0)
  const liquidOpacity = useRef(0)
  const liquidColor = useRef(new Color('#bfdbfe'))
  const sedimentHeight = useRef(0)
  const sedimentColor = useRef(new Color('#94a3b8'))
  const scratch = useRef(new Color())

  useFrame((_state, delta) => {
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    const colorRate = 1 - Math.exp(-5.5 * dt)
    const heightRate = 1 - Math.exp(-7 * dt)

    liquidHeight.current = MathUtils.lerp(liquidHeight.current, targetHeight, heightRate)
    sedimentHeight.current = MathUtils.lerp(
      sedimentHeight.current,
      targetSedimentHeight,
      heightRate,
    )

    scratch.current.set(targetLiquidColor)
    liquidColor.current.lerp(scratch.current, colorRate)
    liquidOpacity.current = MathUtils.lerp(
      liquidOpacity.current,
      targetLiquidOpacity,
      colorRate,
    )

    scratch.current.set(targetSedimentColor)
    sedimentColor.current.lerp(scratch.current, colorRate)

    const liquid = liquidMesh.current
    const liquidMaterial = liquidMat.current
    const meniscus = meniscusMesh.current
    const meniscusMaterial = meniscusMat.current
    if (liquid !== null && liquidMaterial !== null) {
      const visible = liquidHeight.current > 0.004 && liquidOpacity.current > 0.02
      liquid.visible = visible
      if (meniscus !== null && meniscusMaterial !== null) {
        meniscus.visible = visible
      }
      if (visible) {
        liquid.scale.set(1, Math.max(0.002, liquidHeight.current), 1)
        liquid.position.y = LIQUID_BASE_Y + liquidHeight.current / 2
        liquidMaterial.color.copy(liquidColor.current)
        liquidMaterial.opacity = liquidOpacity.current
        if (meniscus !== null && meniscusMaterial !== null) {
          const t = Math.min(1, liquidHeight.current / 0.144)
          const r = MathUtils.lerp(0.052, 0.061, t)
          meniscus.position.y = LIQUID_BASE_Y + liquidHeight.current
          meniscus.scale.set(r / 0.056, r / 0.056, 1)
          meniscusMaterial.color.copy(liquidColor.current).lerp(scratch.current.set('#ffffff'), 0.35)
          meniscusMaterial.opacity = Math.min(0.75, liquidOpacity.current + 0.15)
        }
      }
    }

    const sediment = sedimentMesh.current
    const sedimentMaterial = sedimentMat.current
    if (sediment !== null && sedimentMaterial !== null) {
      const visible = sedimentHeight.current > 0.003
      sediment.visible = visible
      if (visible) {
        sediment.scale.set(1, Math.max(0.002, sedimentHeight.current), 1)
        sediment.position.y = LIQUID_BASE_Y + sedimentHeight.current / 2
        sedimentMaterial.color.copy(sedimentColor.current)
        sedimentMaterial.emissive.copy(sedimentColor.current)
        sedimentMaterial.emissiveIntensity = isDarkSolid ? 0.04 : 0.24
      }
      const topY = LIQUID_BASE_Y + sedimentHeight.current
      for (let i = 0; i < granuleRefs.current.length; i++) {
        const g = granuleRefs.current[i]
        if (g === null) continue
        g.visible = visible
        if (visible) {
          const angle = pseudoRandom(i, 41) * Math.PI * 2
          const dist = 0.008 + pseudoRandom(i, 42) * 0.036
          const s = 0.0055 + pseudoRandom(i, 43) * 0.0055
          g.position.set(
            Math.cos(angle) * dist,
            topY + s * 0.35,
            Math.sin(angle) * dist,
          )
          g.scale.set(s * 1.15, s * 0.72, s)
          if (g.material instanceof MeshStandardMaterial) {
            g.material.color.copy(sedimentColor.current)
            g.material.emissive.copy(sedimentColor.current)
            g.material.emissiveIntensity = isDarkSolid ? 0.05 : 0.28
          }
        }
      }
    }
  })

  return (
    <>
      <mesh ref={sedimentMesh} visible={false} renderOrder={0}>
        <cylinderGeometry args={[0.053, 0.049, 1, 28]} />
        <meshStandardMaterial
          ref={sedimentMat}
          color="#94a3b8"
          emissive="#94a3b8"
          emissiveIntensity={0.22}
          roughness={0.82}
          metalness={0.04}
        />
      </mesh>

      {/* Textured precipitate granules resting on top of the solid layer */}
      {Array.from({ length: 14 }, (_, index) => (
        <mesh
          key={`granule-${index}`}
          visible={false}
          renderOrder={0}
          ref={(node) => {
            granuleRefs.current[index] = node
          }}
        >
          <dodecahedronGeometry args={[1, 0]} />
          <meshStandardMaterial
            color="#94a3b8"
            emissive="#94a3b8"
            emissiveIntensity={0.24}
            roughness={0.88}
            metalness={0.05}
          />
        </mesh>
      ))}

      <mesh ref={liquidMesh} visible={false} renderOrder={1}>
        <cylinderGeometry args={[0.059, 0.05, 1, 32]} />
        <meshPhysicalMaterial
          ref={liquidMat}
          color="#bfdbfe"
          transparent
          opacity={0.45}
          roughness={0.08}
          metalness={0}
          ior={1.333}
          reflectivity={0.9}
          clearcoat={1}
          clearcoatRoughness={0.06}
          envMapIntensity={1.4}
          depthWrite={false}
        />
      </mesh>

      <mesh ref={meniscusMesh} visible={false} rotation={[-Math.PI / 2, 0, 0]} renderOrder={2}>
        <ringGeometry args={[0.051, 0.056, 32]} />
        <meshBasicMaterial
          ref={meniscusMat}
          color="#e0f2fe"
          transparent
          opacity={0.55}
          depthWrite={false}
        />
      </mesh>
    </>
  )
}

function Bubbles() {
  const meshRefs = useRef<Array<Mesh | null>>([])
  const lastSeq = useRef(useLabStore.getState().reactionEvent?.seq ?? 0)
  const config = useRef<GasConfig | null>(null)
  const elapsed = useRef(0)

  useFrame((_state, delta) => {
    const event = useLabStore.getState().reactionEvent
    if (event === null) {
      config.current = null
      lastSeq.current = 0
    } else if (event.seq !== lastSeq.current) {
      lastSeq.current = event.seq
      const visual = reactionVisual(event.reactionId)
      config.current = visual.gas === 'none' ? null : GAS_CONFIG[visual.gas]
      elapsed.current = 0
    }

    const active = config.current
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    const time = elapsed.current + dt

    if (active === null || time >= active.duration) {
      for (const mesh of meshRefs.current) {
        if (mesh !== null) mesh.visible = false
      }
      return
    }
    elapsed.current = time
    const fadeOut = smoothstep(active.duration, active.duration - 0.5, time)

    for (let i = 0; i < BUBBLE_COUNT; i++) {
      const mesh = meshRefs.current[i]
      if (mesh === null) continue
      if (i >= active.count || fadeOut <= 0.001) {
        mesh.visible = false
        continue
      }

      const progress = (pseudoRandom(i, 2) + time * active.rate) % 1
      const baseAngle = pseudoRandom(i, 3) * Math.PI * 2
      const angle = baseAngle + time * (0.28 + pseudoRandom(i, 6) * 0.22)
      const radius = 0.01 + pseudoRandom(i, 4) * 0.031 + progress * 0.004
      const wobble = Math.sin(time * 5.2 + i * 1.7) * 0.0035
      const depthWobble = Math.cos(time * 4.1 + i * 1.3) * 0.0025
      const riseIn = Math.sin(Math.min(1, progress * 5) * Math.PI * 0.5)
      const surfaceFade = progress > 0.88 ? (1 - progress) / 0.12 : 1
      const size =
        active.size *
        (0.7 + pseudoRandom(i, 5) * 0.6) *
        riseIn *
        surfaceFade *
        fadeOut

      mesh.position.set(
        Math.cos(angle) * radius + wobble,
        0.014 + progress * 0.088 + Math.sin(time * 3 + i) * 0.0015,
        Math.sin(angle) * radius + depthWobble,
      )
      mesh.scale.setScalar(Math.max(0.0001, size))
      mesh.visible = true
    }
  })

  return (
    <group>
      {Array.from({ length: BUBBLE_COUNT }, (_, index) => (
        <mesh
          key={index}
          visible={false}
          ref={(node) => {
            meshRefs.current[index] = node
          }}
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial
            color="#e0f2fe"
            emissive="#7dd3fc"
            emissiveIntensity={0.4}
            transparent
            opacity={0.72}
            roughness={0.15}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

function Foam() {
  const meshRefs = useRef<Array<Mesh | null>>([])
  const lastSeq = useRef(useLabStore.getState().reactionEvent?.seq ?? 0)
  const durationRef = useRef(0)
  const elapsed = useRef(0)
  const countRef = useRef(0)
  const thickRef = useRef(false)
  const timeRef = useRef(0)

  useFrame((_state, delta) => {
    const event = useLabStore.getState().reactionEvent
    if (event === null) {
      durationRef.current = 0
      elapsed.current = 0
    } else if (event.seq !== lastSeq.current) {
      lastSeq.current = event.seq
      const visual = reactionVisual(event.reactionId)
      if (visual.foam) {
        thickRef.current = visual.gas === 'fizz'
        durationRef.current = thickRef.current ? 3.2 : 2.8
        countRef.current = thickRef.current ? FOAM_COUNT : 10
      } else {
        durationRef.current = 0
        countRef.current = 0
      }
      elapsed.current = 0
    }

    const dt = Math.min(delta, MAX_FRAME_DELTA)
    const duration = durationRef.current
    if (duration <= 0 || elapsed.current >= duration) {
      for (const mesh of meshRefs.current) {
        if (mesh !== null) mesh.visible = false
      }
      return
    }

    elapsed.current = Math.min(duration, elapsed.current + dt)
    timeRef.current += dt
    const t = elapsed.current / duration
    const envelope = smoothstep(0, 0.12, t) * smoothstep(1, 0.68, t)
    const thick = thickRef.current
    const baseSize = thick ? 0.0095 : 0.0075

    for (let i = 0; i < FOAM_COUNT; i++) {
      const mesh = meshRefs.current[i]
      if (mesh === null) continue
      if (i >= countRef.current || envelope <= 0.01) {
        mesh.visible = false
        continue
      }

      const angle = pseudoRandom(i, 11) * Math.PI * 2 + timeRef.current * 0.12
      const radius = 0.007 + pseudoRandom(i, 12) * 0.037 + Math.sin(timeRef.current * 2 + i) * 0.0015
      const tier = thick && i % 3 === 0 ? 1 : 0
      const size =
        baseSize *
        (0.65 + pseudoRandom(i, 13) * 0.55) *
        envelope *
        (1 + 0.1 * Math.sin(timeRef.current * 7 + i))
      const wobble = Math.sin(timeRef.current * 3.2 + i * 1.7) * 0.0025

      mesh.position.set(
        Math.cos(angle) * radius,
        LIQUID_SURFACE_Y + 0.004 + tier * 0.01 * envelope + wobble,
        Math.sin(angle) * radius,
      )
      mesh.scale.setScalar(Math.max(0.0001, size))
      mesh.visible = true
    }
  })

  return (
    <group>
      {Array.from({ length: FOAM_COUNT }, (_, index) => (
        <mesh
          key={index}
          visible={false}
          ref={(node) => {
            meshRefs.current[index] = node
          }}
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial
            color="#f8fafc"
            emissive="#e2e8f0"
            emissiveIntensity={0.25}
            transparent
            opacity={0.88}
            roughness={0.5}
            depthWrite={false}
          />
        </mesh>
      ))}
    </group>
  )
}

function Steam() {
  const spriteRefs = useRef<Array<Sprite | null>>([])
  const lastSeq = useRef(useLabStore.getState().reactionEvent?.seq ?? 0)
  const burstRemaining = useRef(0)
  const timeRef = useRef(0)
  const steamTexture = useMemo(() => getSteamTexture(), [])

  useFrame((_state, delta) => {
    const store = useLabStore.getState()
    const event = store.reactionEvent
    if (event === null) {
      burstRemaining.current = 0
    } else if (event.seq !== lastSeq.current) {
      lastSeq.current = event.seq
      const visual = reactionVisual(event.reactionId)
      burstRemaining.current = visual.steam ? 3.2 : 0
    }

    const dt = Math.min(delta, MAX_FRAME_DELTA)
    burstRemaining.current = Math.max(0, burstRemaining.current - dt)
    const heating = store.heatOn && store.beakerOnBurner && store.contents.size > 0
    const bursting = burstRemaining.current > 0
    const intensity = bursting ? 1 : heating ? 0.55 : 0
    const activeCount = bursting ? STEAM_COUNT : 8

    if (intensity <= 0) {
      for (const sprite of spriteRefs.current) {
        if (sprite !== null) sprite.visible = false
      }
      return
    }

    timeRef.current += dt * (bursting ? 0.95 : 0.65)
    const time = timeRef.current

    for (let i = 0; i < STEAM_COUNT; i++) {
      const sprite = spriteRefs.current[i]
      if (sprite === null) continue
      if (i >= activeCount) {
        sprite.visible = false
        continue
      }

      const progress = (pseudoRandom(i, 21) + time * 0.85) % 1
      const angle =
        pseudoRandom(i, 22) * Math.PI * 2 + progress * 1.4 * (i % 2 === 0 ? 1 : -1)
      const radius = 0.012 + pseudoRandom(i, 23) * 0.025 + progress * 0.024
      const opacity =
        0.52 *
        intensity *
        smoothstep(0, 0.18, progress) *
        smoothstep(1, 0.45, progress)
      const size =
        (0.036 + progress * 0.085) *
        (0.8 + pseudoRandom(i, 24) * 0.45) *
        (bursting ? 1 : 0.82)

      sprite.position.set(
        Math.cos(angle) * radius,
        0.125 + progress * 0.22,
        Math.sin(angle) * radius,
      )
      sprite.scale.set(size, size, 1)
      sprite.visible = opacity > 0.01
      sprite.material.opacity = opacity
    }
  })

  return (
    <group>
      {Array.from({ length: STEAM_COUNT }, (_, index) => (
        <sprite
          key={index}
          visible={false}
          renderOrder={4}
          ref={(node) => {
            spriteRefs.current[index] = node
          }}
        >
          <spriteMaterial
            map={steamTexture}
            color="#f8fafc"
            transparent
            opacity={0}
            depthWrite={false}
          />
        </sprite>
      ))}
    </group>
  )
}

function Precipitate() {
  const meshRefs = useRef<Array<Mesh | null>>([])
  const lastSeq = useRef(useLabStore.getState().reactionEvent?.seq ?? 0)
  const config = useRef<PrecipitateConfig | null>(null)
  const patternRef = useRef<SolidPattern>('none')
  const elapsed = useRef(0)
  const color = useRef(new Color('#e2e8f0'))

  useFrame((_state, delta) => {
    const event = useLabStore.getState().reactionEvent
    if (event === null) {
      config.current = null
      lastSeq.current = 0
    } else if (event.seq !== lastSeq.current) {
      lastSeq.current = event.seq
      const visual = reactionVisual(event.reactionId)
      if (visual.solidPattern !== 'none') {
        patternRef.current = visual.solidPattern
        config.current = PRECIPITATE_CONFIG[visual.solidPattern]
        elapsed.current = 0
        color.current.set(visual.solidColor ?? '#e2e8f0')
      } else {
        config.current = null
      }
    }

    const active = config.current
    const dt = Math.min(delta, MAX_FRAME_DELTA)
    if (active === null || elapsed.current >= active.duration) {
      for (const mesh of meshRefs.current) {
        if (mesh !== null) mesh.visible = false
      }
      return
    }

    elapsed.current = Math.min(active.duration, elapsed.current + dt)
    const t = elapsed.current / active.duration
    const pattern = patternRef.current

    for (let i = 0; i < PRECIPITATE_COUNT; i++) {
      const mesh = meshRefs.current[i]
      if (mesh === null) continue
      if (i >= active.count) {
        mesh.visible = false
        continue
      }

      const delay = pseudoRandom(i, 31) * 0.35
      if (t < delay) {
        mesh.visible = false
        continue
      }
      const local = Math.min(1, (t - delay) / (1 - delay))
      const angle = pseudoRandom(i, 32) * Math.PI * 2
      const startRadius = 0.008 + pseudoRandom(i, 33) * 0.03
      const radius = startRadius * (1 - active.squeeze * local)
      const sway = Math.sin(elapsed.current * 5 + i * 1.9) * active.wobble * local
      const endY = 0.02 + pseudoRandom(i, 34) * 0.012
      const startY = 0.115 + pseudoRandom(i, 35) * 0.008
      const y = startY - (startY - endY) * Math.pow(local, active.fallPower)
      const appear = Math.min(1, local * 7)
      const settleFade = local > 0.86 ? (1 - local) / 0.14 : 1
      const size = active.size * (0.65 + pseudoRandom(i, 36) * 0.6) * appear * settleFade

      mesh.position.set(
        Math.cos(angle) * radius + sway,
        y,
        Math.sin(angle) * radius + sway * 0.6,
      )
      if (pattern === 'curdy') {
        mesh.scale.set(size * 1.3, size * 0.85, size * 1.1)
      } else if (pattern === 'gel') {
        mesh.scale.set(size * 1.15, size * 0.92, size * 1.15)
      } else {
        mesh.scale.setScalar(Math.max(0.0001, size))
      }
      mesh.visible = size > 0.0004

      if (mesh.material instanceof MeshStandardMaterial) {
        mesh.material.color.copy(color.current)
        mesh.material.emissive.copy(color.current)
        mesh.material.emissiveIntensity = pattern === 'powder' ? 0.06 : 0.28
        mesh.material.opacity = 0.98 * settleFade
      }
    }
  })

  return (
    <group>
      {Array.from({ length: PRECIPITATE_COUNT }, (_, index) => (
        <mesh
          key={index}
          visible={false}
          ref={(node) => {
            meshRefs.current[index] = node
          }}
        >
          <sphereGeometry args={[1, 8, 6]} />
          <meshStandardMaterial
            color="#e2e8f0"
            transparent
            opacity={0.94}
            roughness={0.85}
            metalness={0.05}
          />
        </mesh>
      ))}
    </group>
  )
}

function ReactionGlow() {
  const glowMesh = useRef<Mesh>(null)
  const glowMat = useRef<MeshBasicMaterial>(null)
  const glowLight = useRef<PointLight>(null)
  const lastSeq = useRef(useLabStore.getState().reactionEvent?.seq ?? 0)
  const elapsed = useRef(0)
  const active = useRef(false)
  const strength = useRef(1)
  const color = useRef(new Color('#fb923c'))
  const scratch = useRef(new Color('#000000'))
  const duration = 0.95

  useFrame((_state, delta) => {
    const event = useLabStore.getState().reactionEvent
    if (event === null) {
      active.current = false
    } else if (event.seq !== lastSeq.current) {
      lastSeq.current = event.seq
      const visual = reactionVisual(event.reactionId)
      if (visual.flash !== null) {
        color.current.set(visual.flash)
        strength.current = visual.exothermic ? 1.35 : 1
        elapsed.current = 0
        active.current = true
      } else {
        active.current = false
      }
    }

    const mesh = glowMesh.current
    const material = glowMat.current
    const light = glowLight.current
    if (mesh === null || material === null || light === null) return

    if (!active.current) {
      mesh.visible = false
      light.intensity = 0
      return
    }

    elapsed.current += Math.min(delta, MAX_FRAME_DELTA)
    const t = elapsed.current / duration
    if (t >= 1) {
      active.current = false
      mesh.visible = false
      light.intensity = 0
      return
    }

    const fade = (1 - t) * (1 - t)
    scratch.current.set('#000000')
    material.color.copy(color.current)
    material.opacity = 0.34 * strength.current * fade
    mesh.scale.setScalar(0.72 + 0.75 * t)
    mesh.visible = true
    light.color.copy(color.current)
    light.intensity = 2.4 * strength.current * fade
  })

  return (
    <>
      <mesh ref={glowMesh} position={[0, 0.07, 0]} visible={false} renderOrder={2}>
        <sphereGeometry args={[0.1, 16, 12]} />
        <meshBasicMaterial
          ref={glowMat}
          color="#fb923c"
          transparent
          opacity={0}
          blending={AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
      <pointLight ref={glowLight} position={[0, 0.14, 0]} intensity={0} distance={0.9} decay={1.5} />
    </>
  )
}

export function BeakerEffects() {
  return (
    <>
      <LiquidAndSediment />
      <Bubbles />
      <Foam />
      <Steam />
      <Precipitate />
      <ReactionGlow />
    </>
  )
}

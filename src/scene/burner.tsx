import { useRef } from 'react'
import { AdditiveBlending, DoubleSide } from 'three'
import type { Group, PointLight } from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { useFrame } from '@react-three/fiber'
import { useLabStore } from '../store/useLabStore'
import { Label } from './Label'
import { TRIPOD_TOP_Y, type Vec3 } from './layout'

interface BurnerProps {
  position: Vec3
}

const BURNER_LINES = ['موقد بنزن'] as const
const LEG_ANGLES = [0, (Math.PI * 2) / 3, (Math.PI * 4) / 3] as const

export function Burner({ position }: BurnerProps) {
  const heatOn = useLabStore((state) => state.heatOn)
  const hoveringBurner = useLabStore((state) => state.hoveringBurner)
  const toggleHeat = useLabStore((state) => state.toggleHeat)

  const flameRef = useRef<Group>(null)
  const innerRef = useRef<Group>(null)
  const lightRef = useRef<PointLight>(null)
  const timeRef = useRef(0)

  useFrame((_state, delta) => {
    const flame = flameRef.current
    const inner = innerRef.current
    const light = lightRef.current
    if (flame !== null) flame.visible = heatOn
    if (inner !== null) inner.visible = heatOn

    if (!heatOn) {
      if (light !== null) light.intensity = 0
      return
    }

    timeRef.current += Math.min(delta, 0.05)
    const t = timeRef.current

    if (flame !== null) {
      flame.scale.set(
        1 + Math.sin(t * 17) * 0.05,
        1 + Math.sin(t * 23 + 1.1) * 0.1 + Math.sin(t * 9) * 0.05,
        1 + Math.cos(t * 15) * 0.05,
      )
      flame.rotation.z = Math.sin(t * 13) * 0.04 + Math.sin(t * 21 + 0.7) * 0.025
      flame.rotation.x = Math.sin(t * 11 + 0.4) * 0.06
    }
    if (inner !== null) {
      inner.scale.set(
        1 + Math.sin(t * 29) * 0.07,
        1 + Math.sin(t * 31 + 2) * 0.14,
        1,
      )
    }
    if (light !== null) {
      light.intensity = 1.55 + Math.sin(t * 19) * 0.25
    }
  })

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.nativeEvent.pointerType === 'mouse' && event.nativeEvent.button !== 0) return
    event.stopPropagation()
    toggleHeat()
  }

  return (
    <group position={position}>
      {/* Heavy cast-iron base */}
      <mesh position={[0, 0.01, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.072, 0.082, 0.02, 24]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.55} />
      </mesh>
      <mesh position={[0, 0.026, 0]} castShadow>
        <cylinderGeometry args={[0.038, 0.062, 0.014, 24]} />
        <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.65} />
      </mesh>

      {/* Brass air-intake collar */}
      <mesh position={[0, 0.044, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.024, 0.024, 20]} />
        <meshStandardMaterial color="#b45309" roughness={0.32} metalness={0.85} />
      </mesh>

      {/* Brushed stainless-steel burner barrel */}
      <mesh position={[0, 0.08, 0]} castShadow>
        <cylinderGeometry args={[0.014, 0.016, 0.056, 20]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.28} metalness={0.88} />
      </mesh>

      {/* Glowing nozzle ring */}
      <mesh position={[0, 0.109, 0]}>
        <cylinderGeometry args={[0.017, 0.015, 0.008, 20]} />
        <meshStandardMaterial
          color={heatOn ? '#f97316' : '#64748b'}
          emissive={heatOn ? '#ea580c' : '#000000'}
          emissiveIntensity={heatOn ? 1.8 : 0}
          roughness={0.4}
          metalness={0.75}
        />
      </mesh>

      {/* Realistic Steel Tripod Stand */}
      <mesh position={[0, TRIPOD_TOP_Y - 0.004, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.072, 0.0055, 10, 32]} />
        <meshStandardMaterial
          color={hoveringBurner ? '#4ade80' : '#475569'}
          emissive={hoveringBurner ? '#22c55e' : '#000000'}
          emissiveIntensity={hoveringBurner ? 0.65 : 0}
          roughness={0.38}
          metalness={0.82}
        />
      </mesh>

      {LEG_ANGLES.map((angle, index) => (
        <mesh
          key={index}
          position={[Math.cos(angle) * 0.076, (TRIPOD_TOP_Y - 0.004) / 2, Math.sin(angle) * 0.076]}
          rotation={[Math.sin(angle) * -0.06, 0, Math.cos(angle) * 0.06]}
          castShadow
        >
          <cylinderGeometry args={[0.0045, 0.005, TRIPOD_TOP_Y, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.45} metalness={0.78} />
        </mesh>
      ))}

      {/* Ceramic-center wire gauze mat (where the beaker rests to heat) */}
      <mesh position={[0, TRIPOD_TOP_Y, 0]} receiveShadow>
        <cylinderGeometry args={[0.074, 0.074, 0.004, 24]} />
        <meshStandardMaterial
          color={hoveringBurner ? '#86efac' : '#64748b'}
          roughness={0.75}
          metalness={0.65}
          emissive={heatOn ? '#ea580c' : hoveringBurner ? '#16a34a' : '#000000'}
          emissiveIntensity={heatOn ? 0.25 : hoveringBurner ? 0.4 : 0}
        />
      </mesh>
      <mesh position={[0, TRIPOD_TOP_Y + 0.0025, 0]}>
        <cylinderGeometry args={[0.036, 0.036, 0.002, 20]} />
        <meshStandardMaterial
          color={heatOn ? '#fdba74' : '#e2e8f0'}
          emissive={heatOn ? '#f97316' : '#000000'}
          emissiveIntensity={heatOn ? 0.9 : 0}
          roughness={0.9}
          metalness={0.05}
        />
      </mesh>

      {/* Realistic Bunsen flame: outer blue-amber mantle + hot inner cyan reduction cone */}
      <group ref={flameRef} position={[0, 0.112, 0]} visible={false}>
        <mesh position={[0, 0.04, 0]}>
          <coneGeometry args={[0.022, 0.082, 18]} />
          <meshBasicMaterial
            color="#3b82f6"
            transparent
            opacity={0.48}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
        <mesh position={[0, 0.05, 0]}>
          <coneGeometry args={[0.016, 0.07, 16]} />
          <meshBasicMaterial
            color="#fb923c"
            transparent
            opacity={0.34}
            blending={AdditiveBlending}
            depthWrite={false}
            toneMapped={false}
            side={DoubleSide}
          />
        </mesh>
        <group ref={innerRef}>
          <mesh position={[0, 0.024, 0]}>
            <coneGeometry args={[0.011, 0.048, 16]} />
            <meshBasicMaterial
              color="#38bdf8"
              transparent
              opacity={0.9}
              blending={AdditiveBlending}
              depthWrite={false}
              toneMapped={false}
              side={DoubleSide}
            />
          </mesh>
        </group>
      </group>

      <pointLight
        ref={lightRef}
        position={[0, 0.16, 0]}
        color="#60a5fa"
        intensity={0}
        distance={0.75}
        decay={1.6}
      />

      {/* Invisible hit volume around the burner for tapping. */}
      <mesh position={[0, 0.11, 0]} onPointerDown={handlePointerDown}>
        <cylinderGeometry args={[0.09, 0.09, 0.22, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <Label
        position={[0, 0.255, 0]}
        lines={BURNER_LINES}
        formula={heatOn ? 'شغّال' : 'مطفي'}
        highlighted={heatOn || hoveringBurner}
        accentColor={heatOn ? '#f97316' : '#64748b'}
        scale={[0.092, 0.052, 1]}
      />
    </group>
  )
}

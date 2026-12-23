import { useRef } from 'react'
import type { Mesh } from 'three'
import type { ThreeEvent } from '@react-three/fiber'
import { useFrame } from '@react-three/fiber'
import { useLabStore } from '../store/useLabStore'
import type { Vec3 } from './layout'

interface DropperProps {
  position: Vec3
}

export function Dropper({ position }: DropperProps) {
  const addIndicator = useLabStore((state) => state.addIndicator)
  const bulbRef = useRef<Mesh>(null)
  const lastSeq = useRef(useLabStore.getState().indicatorSeq)
  const pulse = useRef(0)

  useFrame((_state, delta) => {
    const seq = useLabStore.getState().indicatorSeq
    if (seq !== lastSeq.current) {
      lastSeq.current = seq
      pulse.current = 1
    }
    pulse.current = Math.max(0, pulse.current - Math.min(delta, 0.05) * 3)
    const bulb = bulbRef.current
    if (bulb !== null) {
      const scale = 1 + 0.35 * pulse.current
      bulb.scale.set(scale, scale, scale)
    }
  })

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.nativeEvent.pointerType === 'mouse' && event.nativeEvent.button !== 0) return
    event.stopPropagation()
    addIndicator()
  }

  return (
    <group position={position}>
      {/* Internal indicator solution */}
      <mesh position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.014, 0.016, 0.068, 16]} />
        <meshStandardMaterial color="#f472b6" transparent opacity={0.45} roughness={0.18} />
      </mesh>

      {/* Glass dropper vial */}
      <mesh position={[0, 0.05, 0]} castShadow>
        <cylinderGeometry args={[0.017, 0.019, 0.1, 18]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          transparent
          opacity={0.34}
          roughness={0.05}
          clearcoat={1}
          ior={1.47}
          envMapIntensity={1.5}
          depthWrite={false}
        />
      </mesh>

      {/* Metallic collar */}
      <mesh position={[0, 0.106, 0]} castShadow>
        <cylinderGeometry args={[0.019, 0.019, 0.016, 16]} />
        <meshStandardMaterial color="#475569" roughness={0.35} metalness={0.75} />
      </mesh>

      {/* Rubber pipette bulb */}
      <mesh ref={bulbRef} position={[0, 0.132, 0]} castShadow>
        <sphereGeometry args={[0.02, 16, 14]} />
        <meshStandardMaterial color="#be185d" roughness={0.72} metalness={0.05} />
      </mesh>

      {/* Invisible hit volume around the dropper for tapping. */}
      <mesh position={[0, 0.11, 0]} onPointerDown={handlePointerDown}>
        <cylinderGeometry args={[0.05, 0.05, 0.22, 12]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>
    </group>
  )
}

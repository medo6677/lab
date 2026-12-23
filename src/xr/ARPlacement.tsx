import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { DoubleSide, Matrix4, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { useXR, useXRHitTest } from '@react-three/xr'
import { useARStore } from './useARStore'

interface ARPlacementProps {
  children: ReactNode
}

const hitMatrix = new Matrix4()
const hitPosition = new Vector3()
const cameraWorldPos = new Vector3()

export function ARPlacement({ children }: ARPlacementProps) {
  const inAR = useXR((state) => state.mode === 'immersive-ar')
  const session = useXR((state) => state.session)
  const placed = useARStore((state) => state.placed)
  const placedPosition = useARStore((state) => state.placedPosition)
  const placedYaw = useARStore((state) => state.placedYaw)
  const placeAt = useARStore((state) => state.placeAt)
  const placeRequestSeq = useARStore((state) => state.placeRequestSeq)
  const setSurfaceFound = useARStore((state) => state.setSurfaceFound)
  const resetPlacement = useARStore((state) => state.resetPlacement)

  const camera = useThree((state) => state.camera)
  const reticleRef = useRef<Group>(null)
  const ringRef = useRef<Mesh>(null)
  const hasHitRef = useRef(false)
  const latestPosRef = useRef<Vector3>(new Vector3())
  const pulseRef = useRef(0)
  const lastPlaceSeqRef = useRef(placeRequestSeq)

  // Reset placement when exiting AR so next AR session scans fresh.
  useEffect(() => {
    if (!inAR) {
      hasHitRef.current = false
      resetPlacement()
    }
  }, [inAR, resetPlacement])

  // Continuous hit-test from viewer while scanning for a table surface.
  useXRHitTest(
    inAR && !placed
      ? (results, getWorldMatrix) => {
          if (results.length === 0) {
            if (hasHitRef.current) {
              hasHitRef.current = false
              setSurfaceFound(false)
            }
            return
          }
          const ok = getWorldMatrix(hitMatrix, results[0])
          if (!ok) return
          hitPosition.setFromMatrixPosition(hitMatrix)
          latestPosRef.current.copy(hitPosition)
          if (!hasHitRef.current) {
            hasHitRef.current = true
            setSurfaceFound(true)
          }
        }
      : undefined,
    'viewer',
    ['plane', 'point'],
  )

  // Place when user taps the DOM overlay "تثبيت المختبر" button.
  useEffect(() => {
    if (placeRequestSeq === lastPlaceSeqRef.current) return
    lastPlaceSeqRef.current = placeRequestSeq
    if (!inAR || placed || !hasHitRef.current) return
    camera.getWorldPosition(cameraWorldPos)
    const dx = cameraWorldPos.x - latestPosRef.current.x
    const dz = cameraWorldPos.z - latestPosRef.current.z
    const yaw = Math.atan2(dx, dz)
    placeAt(
      [latestPosRef.current.x, latestPosRef.current.y, latestPosRef.current.z],
      yaw,
    )
  }, [camera, inAR, placeAt, placeRequestSeq, placed])

  // Tap-to-place via WebXR select event when surface is detected.
  useEffect(() => {
    if (!inAR || placed || session === undefined) return
    const handleSelect = () => {
      if (!hasHitRef.current) return
      camera.getWorldPosition(cameraWorldPos)
      const dx = cameraWorldPos.x - latestPosRef.current.x
      const dz = cameraWorldPos.z - latestPosRef.current.z
      const yaw = Math.atan2(dx, dz)
      placeAt(
        [latestPosRef.current.x, latestPosRef.current.y, latestPosRef.current.z],
        yaw,
      )
    }
    session.addEventListener('select', handleSelect)
    return () => {
      session.removeEventListener('select', handleSelect)
    }
  }, [camera, inAR, placeAt, placed, session])

  useFrame((_state, delta) => {
    const reticle = reticleRef.current
    if (reticle === null) return
    if (!inAR || placed || !hasHitRef.current) {
      reticle.visible = false
      return
    }
    reticle.visible = true
    reticle.position.copy(latestPosRef.current)
    pulseRef.current += Math.min(delta, 0.05) * 3.5
    const scale = 1 + Math.sin(pulseRef.current) * 0.06
    if (ringRef.current !== null) {
      ringRef.current.scale.set(scale, scale, 1)
    }
  })

  if (!inAR) {
    return <group>{children}</group>
  }

  return (
    <>
      <group ref={reticleRef} visible={false}>
        <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.002, 0]}>
          <ringGeometry args={[0.09, 0.115, 36]} />
          <meshBasicMaterial color="#10b981" side={DoubleSide} transparent opacity={0.9} />
        </mesh>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.003, 0]}>
          <circleGeometry args={[0.018, 20]} />
          <meshBasicMaterial color="#34d399" side={DoubleSide} transparent opacity={0.95} />
        </mesh>
      </group>

      {placed && (
        <group position={placedPosition} rotation={[0, placedYaw, 0]}>
          {children}
        </group>
      )}
    </>
  )
}

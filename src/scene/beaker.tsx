import { useCallback, useEffect, useMemo, useRef } from 'react'
import { BackSide, DoubleSide, MathUtils, Plane, Quaternion, Vector3 } from 'three'
import type { Group, Mesh } from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { useLabStore } from '../store/useLabStore'
import { Label } from './Label'
import { BeakerEffects } from './beaker-effects'
import { getBeakerGraduationsTexture } from './materials'
import {
  BEAKER_HIT_HEIGHT,
  BEAKER_HIT_RADIUS,
  BEAKER_HIT_Y,
  BEAKER_ON_BURNER_POSITION,
  BEAKER_POSITION,
  BENCH_TOP_Y,
  clampToBench,
  isOverBurner,
  type Vec3,
} from './layout'

interface BeakerProps {
  position: Vec3
}

interface PointerCapture {
  setPointerCapture(pointerId: number): void
  releasePointerCapture(pointerId: number): void
}

function isPointerCapture(value: unknown): value is PointerCapture {
  if (typeof value !== 'object' || value === null) return false
  if (!('setPointerCapture' in value) || !('releasePointerCapture' in value)) return false
  return (
    typeof value.setPointerCapture === 'function' &&
    typeof value.releasePointerCapture === 'function'
  )
}

interface DragGesture {
  pointerId: number
  mode: 'pending' | 'drag'
  startRayDirection: Vector3
  grabX: number
  grabZ: number
  capture: PointerCapture
}

const BEAKER_LINES = ['الكأس'] as const
const RAY_DRAG_THRESHOLD = 0.012

const planeNormal = new Vector3(0, 1, 0)
const planePoint = new Vector3(0, BENCH_TOP_Y, 0)
const parentQuat = new Quaternion()
const dynamicPlane = new Plane(new Vector3(0, 1, 0), -BENCH_TOP_Y)
const planeHit = new Vector3()

function computeParentDragPlane(group: Group, localY: number): Plane {
  const parent = group.parent
  if (parent === null) {
    dynamicPlane.set(new Vector3(0, 1, 0), -localY)
    return dynamicPlane
  }
  parent.updateMatrixWorld()
  parent.getWorldQuaternion(parentQuat)
  planeNormal.set(0, 1, 0).applyQuaternion(parentQuat).normalize()
  planePoint.set(0, localY, 0).applyMatrix4(parent.matrixWorld)
  dynamicPlane.setFromNormalAndCoplanarPoint(planeNormal, planePoint)
  return dynamicPlane
}

function worldToParentLocal(group: Group, worldPos: Vector3): Vector3 {
  const parent = group.parent
  if (parent === null) return worldPos
  return parent.worldToLocal(worldPos)
}

function Thermometer() {
  const columnRef = useRef<Mesh>(null)
  const tempRef = useRef(25)

  useFrame((_state, delta) => {
    const store = useLabStore.getState()
    const isExo =
      store.lastReaction?.kind === 'fired' && store.lastReaction.reaction.exothermic === true
    let targetTemp = 25
    if (store.heatOn && store.beakerOnBurner) {
      targetTemp = 25 + Math.max(0.2, store.heatProgress) * 67
    } else if (isExo) {
      targetTemp = 56
    }

    const rate = 1 - Math.exp(-2.2 * Math.min(delta, 0.05))
    tempRef.current = MathUtils.lerp(tempRef.current, targetTemp, rate)
    const frac = Math.min(1, Math.max(0.12, (tempRef.current - 15) / 85))
    const col = columnRef.current
    if (col !== null) {
      const maxLen = 0.115
      const len = maxLen * frac
      col.scale.set(1, len, 1)
      col.position.y = 0.02 + len / 2
    }
  })

  return (
    <group position={[-0.036, 0.015, -0.012]} rotation={[0.08, 0, 0.18]}>
      {/* Glass bulb */}
      <mesh position={[0, 0.012, 0]}>
        <sphereGeometry args={[0.0065, 12, 10]} />
        <meshStandardMaterial color="#dc2626" roughness={0.25} metalness={0.1} />
      </mesh>
      {/* Red alcohol/mercury column */}
      <mesh ref={columnRef} position={[0, 0.04, 0]}>
        <cylinderGeometry args={[0.0018, 0.0018, 1, 8]} />
        <meshStandardMaterial color="#ef4444" emissive="#dc2626" emissiveIntensity={0.35} />
      </mesh>
      {/* Outer glass capillary tube */}
      <mesh position={[0, 0.082, 0]} renderOrder={4}>
        <cylinderGeometry args={[0.0042, 0.0042, 0.142, 12]} />
        <meshPhysicalMaterial
          color="#f8fafc"
          transparent
          opacity={0.32}
          roughness={0.05}
          clearcoat={1}
          depthWrite={false}
        />
      </mesh>
      {/* Yellow hanging cap */}
      <mesh position={[0, 0.155, 0]}>
        <cylinderGeometry args={[0.0046, 0.0046, 0.008, 12]} />
        <meshStandardMaterial color="#eab308" roughness={0.5} />
      </mesh>
    </group>
  )
}

export function Beaker({ position }: BeakerProps) {
  const groupRef = useRef<Group>(null)
  const gestureRef = useRef<DragGesture | null>(null)
  const draggingRef = useRef(false)
  const overBurnerRef = useRef(false)

  const gl = useThree((state) => state.gl)
  const selected = useLabStore((state) => state.selected)
  const hovering = useLabStore((state) => state.hoveringBeaker)
  const beakerOnBurner = useLabStore((state) => state.beakerOnBurner)
  const pourSelected = useLabStore((state) => state.pourSelected)
  const setBeakerOnBurner = useLabStore((state) => state.setBeakerOnBurner)
  const setBeakerDragging = useLabStore((state) => state.setBeakerDragging)
  const setHoveringBurner = useLabStore((state) => state.setHoveringBurner)

  const graduationsTexture = useMemo(() => getBeakerGraduationsTexture(), [])

  const targetPos = beakerOnBurner ? BEAKER_ON_BURNER_POSITION : position

  const abortGesture = useCallback(() => {
    const gesture = gestureRef.current
    if (gesture === null) return
    gestureRef.current = null
    draggingRef.current = false
    overBurnerRef.current = false
    setBeakerDragging(false)
    setHoveringBurner(false)
  }, [setBeakerDragging, setHoveringBurner])

  useEffect(() => {
    const canvas = gl.domElement
    const handleCancel = (event: PointerEvent) => {
      const gesture = gestureRef.current
      if (gesture !== null && gesture.pointerId === event.pointerId) {
        abortGesture()
      }
    }
    canvas.addEventListener('pointercancel', handleCancel)
    canvas.addEventListener('lostpointercapture', handleCancel)
    return () => {
      canvas.removeEventListener('pointercancel', handleCancel)
      canvas.removeEventListener('lostpointercapture', handleCancel)
    }
  }, [abortGesture, gl])

  useFrame((_state, delta) => {
    const group = groupRef.current
    if (group === null || draggingRef.current) return
    const rate = 1 - Math.exp(-10 * Math.min(delta, 0.05))
    group.position.x = MathUtils.lerp(group.position.x, targetPos[0], rate)
    group.position.y = MathUtils.lerp(group.position.y, targetPos[1], rate)
    group.position.z = MathUtils.lerp(group.position.z, targetPos[2], rate)
  })

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.nativeEvent.pointerType === 'mouse' && event.nativeEvent.button !== 0) return

    // If a bottle is selected, tapping the beaker pours the bottle right away.
    if (useLabStore.getState().selected !== null) {
      event.stopPropagation()
      pourSelected()
      return
    }

    if (gestureRef.current !== null) {
      abortGesture()
    }
    if (!isPointerCapture(event.target)) return

    event.stopPropagation()
    let grabX = 0
    let grabZ = 0
    const group = groupRef.current
    if (group !== null) {
      const dragY = useLabStore.getState().beakerOnBurner
        ? BEAKER_ON_BURNER_POSITION[1]
        : BENCH_TOP_Y
      const plane = computeParentDragPlane(group, dragY)
      if (event.ray.intersectPlane(plane, planeHit) !== null) {
        worldToParentLocal(group, planeHit)
        grabX = group.position.x - planeHit.x
        grabZ = group.position.z - planeHit.z
      }
    }

    event.target.setPointerCapture(event.pointerId)
    gestureRef.current = {
      pointerId: event.pointerId,
      mode: 'pending',
      startRayDirection: event.ray.direction.clone(),
      grabX,
      grabZ,
      capture: event.target,
    }
  }

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    const gesture = gestureRef.current
    if (gesture === null || gesture.pointerId !== event.pointerId) return

    if (gesture.mode === 'pending') {
      if (gesture.startRayDirection.angleTo(event.ray.direction) <= RAY_DRAG_THRESHOLD) return
      gesture.mode = 'drag'
      draggingRef.current = true
      setBeakerDragging(true)
    }

    event.stopPropagation()
    const group = groupRef.current
    if (group === null) return
    const plane = computeParentDragPlane(group, BENCH_TOP_Y + 0.08)
    const hit = event.ray.intersectPlane(plane, planeHit)
    if (hit === null) return
    worldToParentLocal(group, hit)

    const [x, z] = clampToBench(hit.x + gesture.grabX, hit.z + gesture.grabZ, BEAKER_HIT_RADIUS)
    const over = isOverBurner(x, z)
    const liftY = over ? BEAKER_ON_BURNER_POSITION[1] : BENCH_TOP_Y + 0.06
    group.position.set(x, liftY, z)

    if (over !== overBurnerRef.current) {
      overBurnerRef.current = over
      setHoveringBurner(over)
    }
  }

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    const gesture = gestureRef.current
    if (gesture === null || gesture.pointerId !== event.pointerId) return

    gestureRef.current = null
    draggingRef.current = false
    overBurnerRef.current = false
    setBeakerDragging(false)
    event.stopPropagation()
    gesture.capture.releasePointerCapture(event.pointerId)

    const rayMoved = gesture.startRayDirection.angleTo(event.ray.direction) > RAY_DRAG_THRESHOLD
    const isDragGesture = gesture.mode === 'drag' || rayMoved
    setHoveringBurner(false)

    if (!isDragGesture) return

    const group = groupRef.current
    if (group === null) return
    const plane = computeParentDragPlane(group, BENCH_TOP_Y + 0.08)
    const hit = event.ray.intersectPlane(plane, planeHit)
    if (hit === null) return
    worldToParentLocal(group, hit)
    const [x, z] = clampToBench(hit.x + gesture.grabX, hit.z + gesture.grabZ, BEAKER_HIT_RADIUS)
    setBeakerOnBurner(isOverBurner(x, z))
  }

  const highlighted = hovering || selected !== null
  const glassEmissive = hovering ? '#22c55e' : highlighted ? '#f59e0b' : '#000000'
  const glassEmissiveIntensity = hovering ? 0.35 : highlighted ? 0.22 : 0

  return (
    <group ref={groupRef} position={BEAKER_POSITION}>
      <BeakerEffects />
      <Thermometer />

      {/* Outer borosilicate glass wall */}
      <mesh position={[0, 0.072, 0]} renderOrder={3}>
        <cylinderGeometry args={[0.066, 0.056, 0.144, 36, 1, true]} />
        <meshPhysicalMaterial
          color="#e6f6ff"
          transparent
          opacity={0.14}
          roughness={0.025}
          metalness={0}
          ior={1.47}
          reflectivity={0.92}
          clearcoat={1}
          clearcoatRoughness={0.025}
          envMapIntensity={2.1}
          side={DoubleSide}
          depthWrite={false}
          emissive={glassEmissive}
          emissiveIntensity={glassEmissiveIntensity}
        />
      </mesh>

      {/* Inner wall gives the glass a visible edge thickness while keeping the AR camera visible. */}
      <mesh position={[0, 0.072, 0]} renderOrder={3}>
        <cylinderGeometry args={[0.062, 0.052, 0.134, 36, 1, true]} />
        <meshPhysicalMaterial
          color="#d7f0ff"
          transparent
          opacity={0.1}
          roughness={0.03}
          metalness={0}
          ior={1.47}
          clearcoat={1}
          clearcoatRoughness={0.03}
          envMapIntensity={1.8}
          side={BackSide}
          depthWrite={false}
        />
      </mesh>

      {/* Graduation markings overlay */}
      <mesh position={[0, 0.072, 0]} renderOrder={4}>
        <cylinderGeometry args={[0.0664, 0.0564, 0.132, 36, 1, true]} />
        <meshBasicMaterial
          map={graduationsTexture}
          transparent
          opacity={0.85}
          depthWrite={false}
        />
      </mesh>

      {/* Flared glass pouring rim */}
      <mesh position={[0, 0.144, 0]} rotation={[Math.PI / 2, 0, 0]} renderOrder={3}>
        <torusGeometry args={[0.066, 0.0035, 12, 40]} />
        <meshPhysicalMaterial
          color="#e7f7ff"
          transparent
          opacity={0.52}
          roughness={0.025}
          clearcoat={1}
          ior={1.47}
          envMapIntensity={2.1}
          depthWrite={false}
        />
      </mesh>

      {/* Thick borosilicate glass base */}
      <mesh position={[0, 0.005, 0]} receiveShadow renderOrder={3}>
        <cylinderGeometry args={[0.056, 0.056, 0.01, 36]} />
        <meshPhysicalMaterial
          color="#dff4ff"
          transparent
          opacity={0.24}
          roughness={0.035}
          clearcoat={1}
          ior={1.47}
          envMapIntensity={1.9}
          depthWrite={false}
        />
      </mesh>

      {/* Invisible hit volume, larger than the glass for fingers. */}
      <mesh
        position={[0, BEAKER_HIT_Y, 0]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <cylinderGeometry args={[BEAKER_HIT_RADIUS, BEAKER_HIT_RADIUS, BEAKER_HIT_HEIGHT, 16]} />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <Label
        position={[0, 0.195, 0]}
        lines={BEAKER_LINES}
        formula={beakerOnBurner ? 'على النار' : '250 ml'}
        highlighted={highlighted || beakerOnBurner}
        accentColor={beakerOnBurner ? '#f97316' : '#f59e0b'}
        scale={[0.09, 0.052, 1]}
      />
    </group>
  )
}

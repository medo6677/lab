import { useCallback, useEffect, useRef } from 'react'
import { Plane, Quaternion, Vector3 } from 'three'
import type { Group } from 'three'
import { useThree } from '@react-three/fiber'
import type { ThreeEvent } from '@react-three/fiber'
import { useLabStore } from '../store/useLabStore'
import { Label } from './Label'
import {
  BENCH_TOP_Y,
  BOTTLE_HIT_HEIGHT,
  BOTTLE_HIT_RADIUS,
  BOTTLE_HIT_Y,
  clampToBench,
  getActiveBeakerPosition,
  isOverBeaker,
  type Vec3,
} from './layout'

interface BottleProps {
  id: string
  labelLines: readonly string[]
  formula: string
  color: string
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

interface Gesture {
  pointerId: number
  mode: 'pending' | 'drag'
  startX: number
  startY: number
  grabX: number
  grabZ: number
  capture: PointerCapture
}

const TAP_THRESHOLD = 8
const AMBER_BOTTLES = new Set(['agno3', 'fecl3', 'pbno32', 'ki'])
const SOLID_BOTTLES = new Set(['zn', 'caco3', 'cuso4_5h2o', 'nahco3'])

const planeNormal = new Vector3(0, 1, 0)
const planePoint = new Vector3(0, BENCH_TOP_Y, 0)
const parentQuat = new Quaternion()
const dynamicPlane = new Plane(new Vector3(0, 1, 0), -BENCH_TOP_Y)
const planeHit = new Vector3()

function computeParentDragPlane(group: Group): Plane {
  const parent = group.parent
  if (parent === null) {
    dynamicPlane.set(new Vector3(0, 1, 0), -BENCH_TOP_Y)
    return dynamicPlane
  }
  parent.updateMatrixWorld()
  parent.getWorldQuaternion(parentQuat)
  planeNormal.set(0, 1, 0).applyQuaternion(parentQuat).normalize()
  planePoint.set(0, BENCH_TOP_Y, 0).applyMatrix4(parent.matrixWorld)
  dynamicPlane.setFromNormalAndCoplanarPoint(planeNormal, planePoint)
  return dynamicPlane
}

function worldToParentLocal(group: Group, worldPos: Vector3): Vector3 {
  const parent = group.parent
  if (parent === null) return worldPos
  return parent.worldToLocal(worldPos)
}

export function Bottle({ id, labelLines, formula, color, position }: BottleProps) {
  const groupRef = useRef<Group>(null)
  const gestureRef = useRef<Gesture | null>(null)
  const overBeakerRef = useRef(false)

  const gl = useThree((state) => state.gl)
  const selected = useLabStore((state) => state.selected)
  const dragging = useLabStore((state) => state.dragging)
  const addToVessel = useLabStore((state) => state.addToVessel)
  const selectBottle = useLabStore((state) => state.selectBottle)
  const startDrag = useLabStore((state) => state.startDrag)
  const endDrag = useLabStore((state) => state.endDrag)
  const setHoveringBeaker = useLabStore((state) => state.setHoveringBeaker)

  const isSelected = selected === id
  const isDragging = dragging === id

  const returnHome = useCallback(() => {
    groupRef.current?.position.set(position[0], position[1], position[2])
  }, [position])

  const abortGesture = useCallback(() => {
    const gesture = gestureRef.current
    if (gesture === null) return
    gestureRef.current = null
    overBeakerRef.current = false
    if (gesture.mode === 'drag') {
      returnHome()
      endDrag()
    }
    setHoveringBeaker(false)
  }, [endDrag, returnHome, setHoveringBeaker])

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

  const handlePointerDown = (event: ThreeEvent<PointerEvent>) => {
    if (event.nativeEvent.pointerType === 'mouse' && event.nativeEvent.button !== 0) return
    if (gestureRef.current !== null) {
      abortGesture()
    }
    if (!isPointerCapture(event.target)) return

    event.stopPropagation()
    let grabX = 0
    let grabZ = 0
    const group = groupRef.current
    if (group !== null) {
      const plane = computeParentDragPlane(group)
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
      startX: event.clientX,
      startY: event.clientY,
      grabX,
      grabZ,
      capture: event.target,
    }
  }

  const handlePointerMove = (event: ThreeEvent<PointerEvent>) => {
    const gesture = gestureRef.current
    if (gesture === null || gesture.pointerId !== event.pointerId) return

    if (gesture.mode === 'pending') {
      const moved = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY)
      if (moved <= TAP_THRESHOLD) return
      gesture.mode = 'drag'
      startDrag(id)
    }

    event.stopPropagation()
    const group = groupRef.current
    if (group === null) return
    const plane = computeParentDragPlane(group)
    const hit = event.ray.intersectPlane(plane, planeHit)
    if (hit === null) return
    worldToParentLocal(group, hit)

    const [x, z] = clampToBench(hit.x + gesture.grabX, hit.z + gesture.grabZ, BOTTLE_HIT_RADIUS)
    group.position.set(x, position[1], z)

    const over = isOverBeaker(x, z, getActiveBeakerPosition(useLabStore.getState().beakerOnBurner))
    if (over !== overBeakerRef.current) {
      overBeakerRef.current = over
      setHoveringBeaker(over)
    }
  }

  const handlePointerUp = (event: ThreeEvent<PointerEvent>) => {
    const gesture = gestureRef.current
    if (gesture === null || gesture.pointerId !== event.pointerId) return

    gestureRef.current = null
    overBeakerRef.current = false
    event.stopPropagation()
    gesture.capture.releasePointerCapture(event.pointerId)

    const moved = Math.hypot(event.clientX - gesture.startX, event.clientY - gesture.startY)
    const isDragGesture = gesture.mode === 'drag' || moved > TAP_THRESHOLD

    if (!isDragGesture) {
      const current = useLabStore.getState().selected
      setHoveringBeaker(false)
      selectBottle(current === id ? null : id)
      return
    }

    let over = false
    const group = groupRef.current
    if (group !== null) {
      const plane = computeParentDragPlane(group)
      const hit = event.ray.intersectPlane(plane, planeHit)
      if (hit !== null) {
        worldToParentLocal(group, hit)
        const [x, z] = clampToBench(hit.x + gesture.grabX, hit.z + gesture.grabZ, BOTTLE_HIT_RADIUS)
        over = isOverBeaker(x, z, getActiveBeakerPosition(useLabStore.getState().beakerOnBurner))
      }
    }

    returnHome()
    setHoveringBeaker(false)
    endDrag()
    if (over) addToVessel(id)
  }

  const highlighted = isSelected || isDragging
  const isAmber = AMBER_BOTTLES.has(id)
  const isSolid = SOLID_BOTTLES.has(id)
  const glassTint = isAmber ? '#92400e' : '#e2e8f0'
  const fillColor = color === '#f8fafc' ? '#dbeafe' : color

  return (
    <group ref={groupRef} position={position}>
      {/* Internal reagent fill (liquid or solid powder) */}
      <mesh position={[0, isSolid ? 0.036 : 0.056, 0]} castShadow>
        <cylinderGeometry args={[0.036, 0.038, isSolid ? 0.062 : 0.098, 20]} />
        <meshStandardMaterial
          color={fillColor}
          roughness={isSolid ? 0.85 : 0.18}
          metalness={id === 'zn' ? 0.65 : 0.05}
          transparent={!isSolid}
          opacity={isSolid ? 0.96 : 0.72}
        />
      </mesh>

      {/* Glass bottle body */}
      <mesh position={[0, 0.068, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.042, 0.044, 0.136, 24]} />
        <meshPhysicalMaterial
          color={glassTint}
          transparent
          opacity={isAmber ? 0.56 : 0.28}
          roughness={0.06}
          metalness={0.04}
          ior={1.48}
          reflectivity={0.92}
          clearcoat={1}
          clearcoatRoughness={0.05}
          envMapIntensity={1.5}
          depthWrite={false}
          emissive={highlighted ? '#16a34a' : '#000000'}
          emissiveIntensity={highlighted ? 0.35 : 0}
        />
      </mesh>

      {/* Glass shoulder */}
      <mesh position={[0, 0.15, 0]}>
        <cylinderGeometry args={[0.02, 0.042, 0.028, 24]} />
        <meshPhysicalMaterial
          color={glassTint}
          transparent
          opacity={isAmber ? 0.56 : 0.28}
          roughness={0.06}
          clearcoat={1}
          ior={1.48}
          envMapIntensity={1.5}
          depthWrite={false}
          emissive={highlighted ? '#16a34a' : '#000000'}
          emissiveIntensity={highlighted ? 0.35 : 0}
        />
      </mesh>

      {/* Glass neck */}
      <mesh position={[0, 0.174, 0]}>
        <cylinderGeometry args={[0.019, 0.019, 0.022, 18]} />
        <meshPhysicalMaterial
          color={glassTint}
          transparent
          opacity={isAmber ? 0.62 : 0.34}
          roughness={0.08}
          clearcoat={1}
          envMapIntensity={1.4}
          depthWrite={false}
        />
      </mesh>

      {/* Ribbed phenolic screw cap */}
      <mesh position={[0, 0.195, 0]} castShadow>
        <cylinderGeometry args={[0.023, 0.024, 0.022, 18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.65} metalness={0.12} />
      </mesh>
      <mesh position={[0, 0.207, 0]}>
        <cylinderGeometry args={[0.021, 0.023, 0.004, 18]} />
        <meshStandardMaterial color="#334155" roughness={0.55} metalness={0.15} />
      </mesh>

      {/* Invisible hit volume, larger than the bottle itself for fingers. */}
      <mesh
        position={[0, BOTTLE_HIT_Y, 0]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
      >
        <cylinderGeometry
          args={[BOTTLE_HIT_RADIUS, BOTTLE_HIT_RADIUS, BOTTLE_HIT_HEIGHT, 16]}
        />
        <meshBasicMaterial transparent opacity={0} depthWrite={false} colorWrite={false} />
      </mesh>

      <Label
        position={[0, 0.268, 0]}
        lines={labelLines}
        formula={formula}
        highlighted={highlighted}
        accentColor={color === '#f8fafc' ? '#38bdf8' : color}
        scale={[0.105, 0.06, 1]}
      />
    </group>
  )
}

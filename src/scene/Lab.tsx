import { useMemo } from 'react'
import { GridHelper } from 'three'
import { useFrame } from '@react-three/fiber'
import { useXR } from '@react-three/xr'
import { Beaker } from './beaker'
import { Burner } from './burner'
import { Dropper } from './dropper'
import { Bottle } from './bottle'
import { IndicatorDrop, PourEffect } from './pour-effect'
import { LabEnvironment, getBenchSurfaceTexture } from './materials'
import { useLabStore } from '../store/useLabStore'
import {
  BEAKER_POSITION,
  BENCH_CENTER_Z,
  BENCH_DEPTH,
  BENCH_HEIGHT,
  BENCH_TOP_Y,
  BENCH_WIDTH,
  BURNER_POSITION,
  DROPPER_POSITION,
  REAGENT_BOTTLES,
  SHELF_DEPTH,
  SHELF_HEIGHT,
  SHELF_Z,
} from './layout'

// Advances the 3 second heating timer while the burner is lit.
function HeatingClock() {
  const advanceHeating = useLabStore((state) => state.advanceHeating)

  useFrame((_state, delta) => {
    if (useLabStore.getState().heatOn) {
      advanceHeating(Math.min(delta, 0.25))
    }
  })

  return null
}

export function Lab() {
  const inAR = useXR((state) => state.mode === 'immersive-ar')
  const grid = useMemo(() => new GridHelper(1.6, 16, '#334155', '#1e293b'), [])
  const benchTexture = useMemo(() => getBenchSurfaceTexture(), [])

  return (
    <>
      <LabEnvironment />
      <HeatingClock />
      {!inAR && <primitive object={grid} position={[0, -0.002, 0]} />}

      {/* Phenolic-resin laboratory bench */}
      <mesh
        position={[0, BENCH_TOP_Y - BENCH_HEIGHT / 2, BENCH_CENTER_Z]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[BENCH_WIDTH, BENCH_HEIGHT, BENCH_DEPTH]} />
        <meshStandardMaterial
          map={benchTexture}
          color="#1e293b"
          roughness={0.52}
          metalness={0.18}
        />
      </mesh>

      {/* Brushed aluminum bench edge trim */}
      <mesh position={[0, BENCH_TOP_Y - BENCH_HEIGHT / 2, BENCH_CENTER_Z + BENCH_DEPTH / 2 + 0.002]}>
        <boxGeometry args={[BENCH_WIDTH + 0.004, BENCH_HEIGHT * 0.8, 0.004]} />
        <meshStandardMaterial color="#64748b" roughness={0.32} metalness={0.82} />
      </mesh>

      {/* Elevated back reagent shelf for Row 1 visibility */}
      <mesh
        position={[0, BENCH_TOP_Y + SHELF_HEIGHT / 2, SHELF_Z]}
        receiveShadow
        castShadow
      >
        <boxGeometry args={[BENCH_WIDTH - 0.04, SHELF_HEIGHT, SHELF_DEPTH]} />
        <meshStandardMaterial
          map={benchTexture}
          color="#243044"
          roughness={0.48}
          metalness={0.22}
        />
      </mesh>

      <Beaker position={BEAKER_POSITION} />
      <Burner position={BURNER_POSITION} />
      <Dropper position={DROPPER_POSITION} />

      {REAGENT_BOTTLES.map((bottle) => (
        <Bottle
          key={bottle.id}
          id={bottle.id}
          labelLines={bottle.labelLines}
          formula={bottle.formula}
          color={bottle.color}
          position={bottle.position}
        />
      ))}

      <PourEffect />
      <IndicatorDrop />
    </>
  )
}

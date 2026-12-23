import { useEffect, useLayoutEffect, useState } from 'react'
import { Canvas, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { IfInSessionMode, XR, XRDomOverlay, useXR } from '@react-three/xr'
import { MathUtils, PerspectiveCamera } from 'three'
import { Lab } from './Lab'
import { ARPlacement } from '../xr/ARPlacement'
import { xrStore } from '../xr/xrStore'
import { LabHUD, enterARSession } from '../ui/LabHUD'
import { useLabStore } from '../store/useLabStore'

const VIEW_TARGET = { x: 0, y: 0.11, z: 0.03 }
const VIEW_ELEVATION = MathUtils.degToRad(39)
const VIEW_HALF_WIDTH = 0.49
const VIEW_HALF_HEIGHT = 0.48

function fitCamera(camera: PerspectiveCamera, width: number, height: number): void {
  const aspect = width / height
  const tanHalfVertical = Math.tan(MathUtils.degToRad(camera.fov) / 2)
  const tanHalfHorizontal = tanHalfVertical * aspect
  const distance = Math.max(
    VIEW_HALF_WIDTH / tanHalfHorizontal,
    VIEW_HALF_HEIGHT / tanHalfVertical,
  )
  camera.position.set(
    VIEW_TARGET.x,
    VIEW_TARGET.y + distance * Math.sin(VIEW_ELEVATION),
    VIEW_TARGET.z + distance * Math.cos(VIEW_ELEVATION),
  )
  camera.lookAt(VIEW_TARGET.x, VIEW_TARGET.y, VIEW_TARGET.z)
  camera.updateProjectionMatrix()
}

function FitCamera() {
  const inAR = useXR((state) => state.mode === 'immersive-ar')
  const camera = useThree((state) => state.camera)
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)

  useLayoutEffect(() => {
    if (inAR) return
    if (!(camera instanceof PerspectiveCamera) || width === 0 || height === 0) return
    fitCamera(camera, width, height)
  }, [camera, height, inAR, width])

  return null
}

function SceneBackground() {
  const inAR = useXR((state) => state.mode === 'immersive-ar')
  if (inAR) return null
  return <color attach="background" args={['#060b14']} />
}

function PreviewOrbitControls() {
  const inAR = useXR((state) => state.mode === 'immersive-ar')
  const dragging = useLabStore((state) => state.dragging)
  const beakerDragging = useLabStore((state) => state.beakerDragging)
  if (inAR) return null
  return (
    <OrbitControls
      makeDefault
      enabled={dragging === null && !beakerDragging}
      target={[VIEW_TARGET.x, VIEW_TARGET.y, VIEW_TARGET.z]}
      enableDamping
      dampingFactor={0.08}
      minDistance={0.45}
      maxDistance={2.8}
      maxPolarAngle={Math.PI * 0.48}
    />
  )
}

export function Preview() {
  const [arSupported, setArSupported] = useState<boolean | null>(null)
  const [inAR, setInAR] = useState(false)
  const [arError, setArError] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    if (typeof navigator === 'undefined' || navigator.xr === undefined) {
      setArSupported(false)
      return
    }
    navigator.xr
      .isSessionSupported('immersive-ar')
      .then((supported) => {
        if (active) setArSupported(supported)
      })
      .catch(() => {
        if (active) setArSupported(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return xrStore.subscribe((state) => {
      setInAR(state.mode === 'immersive-ar')
    })
  }, [])

  const handleEnterAR = () => enterARSession(setArError)
  const handleExitAR = () => {
    void xrStore.getState().session?.end()
  }

  return (
    <div
      className="relative h-dvh w-full overflow-hidden bg-slate-950"
      style={{ touchAction: 'none' }}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true }}
        camera={{ fov: 45, near: 0.05, far: 50, position: [0, 1.05, 1.9] }}
      >
        <XR store={xrStore}>
          <SceneBackground />
          <FitCamera />
          <hemisphereLight args={['#f8fafc', '#1e293b', 0.95]} />
          <directionalLight
            position={[2, 3.2, 2.5]}
            intensity={2.4}
            castShadow
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-bias={-0.0005}
          />
          <directionalLight position={[-2.5, 2, 1]} intensity={0.9} color="#93c5fd" />

          <ARPlacement>
            <Lab />
          </ARPlacement>
          <PreviewOrbitControls />

          <IfInSessionMode allow="immersive-ar">
            <XRDomOverlay>
              <LabHUD
                inAR={true}
                arSupported={arSupported}
                arError={arError}
                onEnterAR={handleEnterAR}
                onExitAR={handleExitAR}
              />
            </XRDomOverlay>
          </IfInSessionMode>
        </XR>
      </Canvas>

      {!inAR && (
        <LabHUD
          inAR={false}
          arSupported={arSupported}
          arError={arError}
          onEnterAR={handleEnterAR}
          onExitAR={handleExitAR}
        />
      )}
    </div>
  )
}

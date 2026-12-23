import { useEffect } from 'react'
import { CanvasTexture, LinearFilter, PMREMGenerator, RepeatWrapping, SRGBColorSpace } from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { useThree } from '@react-three/fiber'

let cachedSteamTexture: CanvasTexture | null = null
let cachedGraduationsTexture: CanvasTexture | null = null
let cachedBenchTexture: CanvasTexture | null = null

export function getSteamTexture(): CanvasTexture {
  if (cachedSteamTexture !== null) return cachedSteamTexture
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx !== null) {
    const half = size / 2
    const grad = ctx.createRadialGradient(half, half, 2, half, half, half)
    grad.addColorStop(0, 'rgba(248, 250, 252, 0.85)')
    grad.addColorStop(0.35, 'rgba(226, 232, 240, 0.45)')
    grad.addColorStop(0.7, 'rgba(203, 213, 225, 0.14)')
    grad.addColorStop(1, 'rgba(203, 213, 225, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  cachedSteamTexture = tex
  return tex
}

export function getBeakerGraduationsTexture(): CanvasTexture {
  if (cachedGraduationsTexture !== null) return cachedGraduationsTexture
  const width = 512
  const height = 256
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (ctx !== null) {
    ctx.clearRect(0, 0, width, height)
    ctx.strokeStyle = 'rgba(241, 245, 249, 0.82)'
    ctx.fillStyle = 'rgba(241, 245, 249, 0.9)'
    ctx.font = 'bold 18px sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'

    const centerX = width * 0.5
    const marks = [
      { y: 205, label: '50' },
      { y: 162, label: '100' },
      { y: 119, label: '150' },
      { y: 76, label: '200' },
      { y: 34, label: '250 ml' },
    ]
    for (const mark of marks) {
      ctx.lineWidth = 2.5
      ctx.beginPath()
      ctx.moveTo(centerX - 24, mark.y)
      ctx.lineTo(centerX + 12, mark.y)
      ctx.stroke()
      ctx.fillText(mark.label, centerX + 18, mark.y)
    }

    // Intermediate half-step ticks
    ctx.lineWidth = 1.5
    for (const y of [183.5, 140.5, 97.5, 55]) {
      ctx.beginPath()
      ctx.moveTo(centerX - 16, y)
      ctx.lineTo(centerX + 4, y)
      ctx.stroke()
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  cachedGraduationsTexture = tex
  return tex
}

export function getBenchSurfaceTexture(): CanvasTexture {
  if (cachedBenchTexture !== null) return cachedBenchTexture
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx !== null) {
    ctx.fillStyle = '#18202c'
    ctx.fillRect(0, 0, size, size)
    for (let i = 0; i < 1800; i++) {
      const x = (Math.sin(i * 12.9898) * 43758.5453) % 1
      const y = (Math.sin(i * 78.233) * 43758.5453) % 1
      const px = Math.abs(x) * size
      const py = Math.abs(y) * size
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.06)'
      ctx.fillRect(px, py, 2, 2)
    }
  }
  const tex = new CanvasTexture(canvas)
  tex.wrapS = RepeatWrapping
  tex.wrapT = RepeatWrapping
  tex.repeat.set(4, 4)
  tex.colorSpace = SRGBColorSpace
  cachedBenchTexture = tex
  return tex
}

export function createChemicalLabelTexture(
  lines: readonly string[],
  formula: string,
  highlighted: boolean,
  accentColor = '#10b981',
): CanvasTexture {
  const width = 256
  const height = 148
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')

  if (ctx !== null) {
    ctx.clearRect(0, 0, width, height)

    // Rounded lab-grade chemical label badge
    const r = 18
    ctx.beginPath()
    ctx.moveTo(r, 4)
    ctx.lineTo(width - r, 4)
    ctx.quadraticCurveTo(width - 4, 4, width - 4, r)
    ctx.lineTo(width - 4, height - r)
    ctx.quadraticCurveTo(width - 4, height - 4, width - r, height - 4)
    ctx.lineTo(r, height - 4)
    ctx.quadraticCurveTo(4, height - 4, 4, height - r)
    ctx.lineTo(4, r)
    ctx.quadraticCurveTo(4, 4, r, 4)
    ctx.closePath()

    ctx.fillStyle = highlighted ? 'rgba(6, 78, 59, 0.94)' : 'rgba(15, 23, 42, 0.9)'
    ctx.fill()

    ctx.lineWidth = highlighted ? 5 : 3
    ctx.strokeStyle = highlighted ? '#4ade80' : 'rgba(148, 163, 184, 0.55)'
    ctx.stroke()

    // Top accent bar
    ctx.fillStyle = highlighted ? '#4ade80' : accentColor
    ctx.fillRect(20, 12, width - 40, 5)

    // Arabic lines
    ctx.fillStyle = highlighted ? '#ecfdf5' : '#f8fafc'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const fontSize = lines.length > 1 ? 24 : 28
    ctx.font = `700 ${fontSize}px Cairo, "Segoe UI", Tahoma, sans-serif`

    if (lines.length === 1) {
      ctx.fillText(lines[0], width / 2, 58, width - 28)
    } else {
      ctx.fillText(lines[0], width / 2, 45, width - 28)
      ctx.fillText(lines[1], width / 2, 76, width - 28)
    }

    // Chemical formula
    ctx.fillStyle = highlighted ? '#86efac' : '#cbd5e1'
    ctx.font = '600 22px "Segoe UI", Tahoma, sans-serif'
    ctx.fillText(formula, width / 2, 118, width - 28)
  }

  const tex = new CanvasTexture(canvas)
  tex.colorSpace = SRGBColorSpace
  tex.minFilter = LinearFilter
  tex.magFilter = LinearFilter
  tex.needsUpdate = true
  return tex
}

/**
 * Generates an off-network procedural RoomEnvironment cubemap for realistic
 * borosilicate glass refraction and metallic reflections in both AR and 3D preview.
 */
export function LabEnvironment() {
  const gl = useThree((state) => state.gl)
  const scene = useThree((state) => state.scene)

  useEffect(() => {
    const pmrem = new PMREMGenerator(gl)
    pmrem.compileEquirectangularShader()
    const envScene = new RoomEnvironment()
    const renderTarget = pmrem.fromScene(envScene, 0.04)
    const previousEnv = scene.environment
    scene.environment = renderTarget.texture

    return () => {
      scene.environment = previousEnv
      renderTarget.dispose()
      envScene.dispose()
      pmrem.dispose()
    }
  }, [gl, scene])

  return null
}

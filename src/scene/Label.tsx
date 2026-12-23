import { useEffect, useMemo } from 'react'
import { createChemicalLabelTexture } from './materials'
import type { Vec3 } from './layout'

interface LabelProps {
  position: Vec3
  lines: readonly string[]
  formula?: string
  highlighted?: boolean
  accentColor?: string
  scale?: readonly [number, number, number]
}

/**
 * 3D billboarded canvas-texture label that renders cleanly in both WebXR AR
 * and standard 3D preview mode.
 */
export function Label({
  position,
  lines,
  formula = '',
  highlighted = false,
  accentColor = '#10b981',
  scale = [0.115, 0.066, 1],
}: LabelProps) {
  const texture = useMemo(
    () => createChemicalLabelTexture(lines, formula, highlighted, accentColor),
    [lines, formula, highlighted, accentColor],
  )

  useEffect(() => {
    return () => {
      texture.dispose()
    }
  }, [texture])

  return (
    <sprite position={position} scale={[scale[0], scale[1], scale[2]]} renderOrder={5}>
      <spriteMaterial map={texture} transparent depthWrite={false} depthTest={true} />
    </sprite>
  )
}

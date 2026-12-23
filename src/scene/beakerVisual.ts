import { getSubstance } from '../domain/substances'

export interface SolidTarget {
  id: string
  color: string
}

export interface LiquidTarget {
  color: string
  opacity: number
}

export interface BeakerVisualTarget {
  liquid: LiquidTarget | null
  solids: readonly SolidTarget[]
  liquidUnits: number
}

const COLORED_SOLUTIONS: Record<string, LiquidTarget> = {
  cuso4: { color: '#3b82f6', opacity: 0.72 },
  fecl3: { color: '#b45309', opacity: 0.78 },
}

// Translucent turbidity tint matching each precipitate so the solid underneath
// stays vivid and unmistakable instead of being washed out by flat grey haze.
const PRECIPITATE_HAZE: Record<string, LiquidTarget> = {
  cuoh2: { color: '#60a5fa', opacity: 0.28 },
  pbi2: { color: '#fde047', opacity: 0.26 },
  feoh3: { color: '#ea580c', opacity: 0.26 },
  cuo: { color: '#94a3b8', opacity: 0.22 },
  agcl: { color: '#f1f5f9', opacity: 0.34 },
  baso4: { color: '#f1f5f9', opacity: 0.34 },
  cuso4_anhydrous: { color: '#e0f2fe', opacity: 0.26 },
}

const CLEAR_LIQUID: LiquidTarget = { color: '#bfdbfe', opacity: 0.45 }
const PRECIPITATE_LIQUID: LiquidTarget = { color: '#cbd5e1', opacity: 0.26 }
const PHENOLPHTHALEIN_PINK: LiquidTarget = { color: '#ec4899', opacity: 0.62 }
const INDICATOR_CLEAR: LiquidTarget = { color: '#e2e8f0', opacity: 0.26 }

export function deriveBeakerVisual(
  contents: ReadonlySet<string>,
  indicatorAdded: boolean,
): BeakerVisualTarget {
  const solids: SolidTarget[] = []
  let liquidUnits = 0
  let colored: LiquidTarget | null = null

  for (const id of contents) {
    const substance = getSubstance(id)
    if (substance === undefined) continue

    if (substance.state === 'solid') {
      solids.push({ id, color: substance.color })
      continue
    }
    if (substance.state !== 'aqueous' && substance.state !== 'liquid') continue

    liquidUnits += 1
    const solution = COLORED_SOLUTIONS[id]
    if (solution !== undefined && colored === null) {
      colored = solution
    }
  }

  if (liquidUnits === 0) {
    return { liquid: null, solids, liquidUnits: 0 }
  }
  if (indicatorAdded && contents.has('naoh')) {
    return { liquid: { ...PHENOLPHTHALEIN_PINK }, solids, liquidUnits }
  }
  if (colored !== null) {
    return { liquid: { ...colored }, solids, liquidUnits }
  }
  if (indicatorAdded) {
    return { liquid: { ...INDICATOR_CLEAR }, solids, liquidUnits }
  }
  if (solids.length > 0) {
    const topSolid = solids[solids.length - 1]
    const haze = PRECIPITATE_HAZE[topSolid.id] ?? PRECIPITATE_LIQUID
    return { liquid: { ...haze }, solids, liquidUnits }
  }
  return { liquid: { ...CLEAR_LIQUID }, solids, liquidUnits }
}

import { describe, expect, it } from 'vitest'
import { deriveBeakerVisual } from './beakerVisual'

const setOf = (...ids: string[]): Set<string> => new Set(ids)

describe('beaker visual derivation', () => {
  it('has no liquid for an empty beaker', () => {
    const visual = deriveBeakerVisual(setOf(), false)
    expect(visual.liquid).toBeNull()
    expect(visual.solids).toEqual([])
  })

  it('shows clear liquid for a clear aqueous solution', () => {
    const visual = deriveBeakerVisual(setOf('hcl'), false)
    expect(visual.liquid).not.toBeNull()
    expect(visual.solids).toEqual([])
  })

  it('colours copper sulfate solution blue and iron chloride amber', () => {
    expect(deriveBeakerVisual(setOf('cuso4'), false).liquid?.color).toBe('#3b82f6')
    expect(deriveBeakerVisual(setOf('fecl3'), false).liquid?.color).toBe('#b45309')
  })

  it('lists solid substances with their colours', () => {
    const visual = deriveBeakerVisual(setOf('cuso4_5h2o'), false)
    expect(visual.liquid).toBeNull()
    expect(visual.solids).toEqual([{ id: 'cuso4_5h2o', color: '#3b82f6' }])

    const afterHeat = deriveBeakerVisual(setOf('cuso4_anhydrous', 'h2o'), false)
    expect(afterHeat.liquid).not.toBeNull()
    expect(afterHeat.solids).toEqual([{ id: 'cuso4_anhydrous', color: '#f8fafc' }])
  })

  it('turns phenolphthalein pink while NaOH is present', () => {
    const visual = deriveBeakerVisual(setOf('naoh'), true)
    expect(visual.liquid?.color).toBe('#ec4899')
  })

  it('turns phenolphthalein colourless without NaOH', () => {
    const clear = deriveBeakerVisual(setOf('hcl'), true)
    expect(clear.liquid?.color).toBe('#e2e8f0')

    const neutralised = deriveBeakerVisual(setOf('nacl', 'h2o'), true)
    expect(neutralised.liquid?.color).toBe('#e2e8f0')
  })

  it('keeps a coloured solution visible through the indicator', () => {
    expect(deriveBeakerVisual(setOf('fecl3'), true).liquid?.color).toBe('#b45309')
  })

  it('shows the colour of a precipitate in the list of solids', () => {
    const visual = deriveBeakerVisual(setOf('cuoh2', 'na2so4'), false)
    expect(visual.liquid).not.toBeNull()
    expect(visual.solids).toEqual([{ id: 'cuoh2', color: '#3b82f6' }])
  })

  it('ignores gaseous products when choosing the liquid colour', () => {
    const visual = deriveBeakerVisual(setOf('nacl', 'h2o', 'co2'), false)
    expect(visual.liquid).not.toBeNull()
    expect(visual.solids).toEqual([])
  })
})

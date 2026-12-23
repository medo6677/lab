import { describe, expect, it } from 'vitest'
import { reactionVisual } from './effects'
import { allReactions, getReaction } from './reactions'
import { getSubstance } from './substances'

describe('reaction visuals', () => {
  it('defines a visual for every reaction', () => {
    for (const reaction of allReactions()) {
      expect(reactionVisual(reaction.id)).toBeDefined()
    }
  })

  it('gives all 11 reactions a distinct visual signature', () => {
    const signatures = allReactions().map((reaction) =>
      JSON.stringify(reactionVisual(reaction.id)),
    )
    expect(new Set(signatures).size).toBe(11)
  })

  it('matches the authoritative heat and exothermic flags', () => {
    for (const reaction of allReactions()) {
      const visual = reactionVisual(reaction.id)
      expect(visual.heatRequired).toBe(reaction.heatRequired)
      expect(visual.exothermic).toBe(reaction.exothermic === true)
    }
  })

  it('uses the colour of a solid product when a solid appears', () => {
    for (const reaction of allReactions()) {
      const visual = reactionVisual(reaction.id)
      const solidProducts = reaction.products
        .map((id) => getSubstance(id))
        .filter((substance) => substance?.state === 'solid')

      if (solidProducts.length === 0) {
        expect(visual.solidColor).toBeNull()
        expect(visual.solidPattern).toBe('none')
        continue
      }
      expect(solidProducts.map((substance) => substance?.color)).toContain(
        visual.solidColor,
      )
      expect(visual.solidPattern).not.toBe('none')
    }
  })

  it('marks the three bubble reactions with different gas levels', () => {
    expect(reactionVisual(3).gas).toBe('strong')
    expect(reactionVisual(6).gas).toBe('steady')
    expect(reactionVisual(10).gas).toBe('fizz')
  })

  it('gates exactly the two heat-required reactions behind the burner', () => {
    const heated = allReactions()
      .filter((reaction) => reactionVisual(reaction.id).heatRequired)
      .map((reaction) => reaction.id)
    expect(heated).toEqual([5, 11])
    expect(getReaction(5)?.heatRequired).toBe(true)
    expect(getReaction(11)?.heatRequired).toBe(true)
  })

  it('shows steam on reactions 1, 5 and 11 only', () => {
    const steaming = allReactions()
      .filter((reaction) => reactionVisual(reaction.id).steam)
      .map((reaction) => reaction.id)
    expect(steaming).toEqual([1, 5, 11])
  })
})

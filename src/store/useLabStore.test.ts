import { beforeEach, describe, expect, it } from 'vitest'
import { createLabStore } from './useLabStore'

type LabStore = ReturnType<typeof createLabStore>

let store: LabStore

beforeEach(() => {
  store = createLabStore()
})

describe('lab store interactions', () => {
  it('starts with an empty beaker and nothing selected', () => {
    const state = store.getState()
    expect(state.contents.size).toBe(0)
    expect(state.selected).toBeNull()
    expect(state.dragging).toBeNull()
    expect(state.lastReaction).toBeNull()
  })

  it('adds a substance to the vessel and clears the selection', () => {
    store.getState().selectBottle('hcl')
    const result = store.getState().addToVessel('hcl')

    expect(result.kind).toBe('no-match')
    expect([...store.getState().contents]).toEqual(['hcl'])
    expect(store.getState().selected).toBeNull()
  })

  it('ignores duplicate additions', () => {
    store.getState().addToVessel('hcl')
    store.getState().addToVessel('hcl')
    expect([...store.getState().contents]).toEqual(['hcl'])
  })

  it('fires a reaction when the second reactant is poured', () => {
    store.getState().addToVessel('cuso4')
    const result = store.getState().addToVessel('naoh')

    expect(result.kind).toBe('fired')
    expect(store.getState().lastReaction).toBe(result)
    expect([...store.getState().contents].sort()).toEqual(['cuoh2', 'na2so4'])
  })

  it('stores reaction products so a second pour starts from them', () => {
    store.getState().addToVessel('cuso4')
    store.getState().addToVessel('naoh')
    expect([...store.getState().contents].sort()).toEqual(['cuoh2', 'na2so4'])

    // Pouring more CuSO4 must not resurrect the consumed NaOH.
    store.getState().addToVessel('cuso4')
    expect([...store.getState().contents].sort()).toEqual(['cuoh2', 'cuso4', 'na2so4'])
  })

  it('pours the selected bottle into the vessel', () => {
    store.getState().selectBottle('naoh')
    const result = store.getState().pourSelected()

    expect(result).not.toBeNull()
    expect([...store.getState().contents]).toEqual(['naoh'])
    expect(store.getState().selected).toBeNull()
  })

  it('does nothing when pouring with no bottle selected', () => {
    const result = store.getState().pourSelected()
    expect(result).toBeNull()
    expect(store.getState().contents.size).toBe(0)
  })

  it('starts a drag by clearing the selection and ends it cleanly', () => {
    store.getState().selectBottle('hcl')
    store.getState().startDrag('naoh')
    expect(store.getState().selected).toBeNull()
    expect(store.getState().dragging).toBe('naoh')

    store.getState().setHoveringBeaker(true)
    store.getState().endDrag()
    expect(store.getState().dragging).toBeNull()
    expect(store.getState().hoveringBeaker).toBe(false)
  })

  it('empties the beaker and resets interaction state', () => {
    store.getState().addToVessel('hcl')
    store.getState().addToVessel('naoh')
    store.getState().selectBottle('hcl')
    store.getState().setHoveringBeaker(true)

    store.getState().emptyVessel()

    const state = store.getState()
    expect(state.contents.size).toBe(0)
    expect(state.lastReaction).toBeNull()
    expect(state.selected).toBeNull()
    expect(state.hoveringBeaker).toBe(false)
  })

  it('keeps separate vessels per store instance', () => {
    const other = createLabStore()
    store.getState().addToVessel('hcl')
    expect(other.getState().contents.size).toBe(0)
  })
})

describe('heating progress', () => {
  it('waits a full 3 seconds of heating before a heat reaction fires', () => {
    store.getState().addToVessel('cuso4')
    const made = store.getState().addToVessel('naoh')
    expect(made.kind).toBe('fired')
    expect([...store.getState().contents].sort()).toEqual(['cuoh2', 'na2so4'])

    store.getState().setBeakerOnBurner(true)
    store.getState().setHeat(true)
    expect(store.getState().heatOn).toBe(true)
    expect(store.getState().heatProgress).toBe(0)
    expect(store.getState().heatReady).toBe(false)

    store.getState().advanceHeating(1.5)
    expect(store.getState().heatProgress).toBeCloseTo(0.5)
    expect(store.getState().contents.has('cuoh2')).toBe(true)
    expect(store.getState().lastReaction?.kind).toBe('fired')

    store.getState().advanceHeating(1.4)
    expect(store.getState().heatReady).toBe(false)
    expect(store.getState().contents.has('cuoh2')).toBe(true)

    store.getState().advanceHeating(0.2)
    const state = store.getState()
    expect(state.heatReady).toBe(true)
    expect(state.heatProgress).toBe(1)
    expect(state.lastReaction?.kind).toBe('fired')
    expect([...state.contents].sort()).toEqual(['cuo', 'h2o', 'na2so4'])
    expect(state.reactionEvent?.reactionId).toBe(5)
  })

  it('does not advance or fire while the beaker is not on the burner', () => {
    store.getState().addToVessel('cuoh2')
    store.getState().setHeat(true)
    store.getState().advanceHeating(5)
    expect(store.getState().heatProgress).toBe(0)
    expect(store.getState().heatReady).toBe(false)
    expect(store.getState().contents.has('cuoh2')).toBe(true)
  })

  it('does not advance or fire while the burner is off', () => {
    store.getState().addToVessel('cuoh2')
    store.getState().setBeakerOnBurner(true)
    store.getState().advanceHeating(5)
    expect(store.getState().heatProgress).toBe(0)
    expect(store.getState().heatReady).toBe(false)
    expect(store.getState().contents.has('cuoh2')).toBe(true)
  })

  it('fires a heat reaction immediately when the beaker is already hot', () => {
    store.getState().setBeakerOnBurner(true)
    store.getState().setHeat(true)
    store.getState().advanceHeating(3)
    expect(store.getState().heatReady).toBe(true)

    const result = store.getState().addToVessel('cuso4_5h2o')
    expect(result.kind).toBe('fired')
    expect(store.getState().reactionEvent?.reactionId).toBe(11)
    expect([...store.getState().contents].sort()).toEqual(['cuso4_anhydrous', 'h2o'])
  })

  it('resets progress when the burner is turned off', () => {
    store.getState().setBeakerOnBurner(true)
    store.getState().setHeat(true)
    store.getState().advanceHeating(2)
    expect(store.getState().heatProgress).toBeGreaterThan(0.6)

    store.getState().toggleHeat()
    expect(store.getState().heatOn).toBe(false)
    expect(store.getState().heatProgress).toBe(0)
    expect(store.getState().heatReady).toBe(false)
  })

  it('ignores non-positive or non-finite heating deltas', () => {
    store.getState().setHeat(true)
    store.getState().advanceHeating(0)
    store.getState().advanceHeating(-1)
    store.getState().advanceHeating(Number.NaN)
    expect(store.getState().heatProgress).toBe(0)
  })
})

describe('effect events and indicator', () => {
  it('records a pour event for each addition', () => {
    store.getState().addToVessel('hcl')
    expect(store.getState().pourEvent?.bottleId).toBe('hcl')
    const firstSeq = store.getState().pourEvent?.seq ?? 0

    store.getState().addToVessel('naoh')
    expect(store.getState().pourEvent?.bottleId).toBe('naoh')
    expect(store.getState().pourEvent?.seq).toBeGreaterThan(firstSeq)
    expect(store.getState().reactionEvent?.reactionId).toBe(1)
    expect(store.getState().reactionEvent?.toxic).toBe(false)
  })

  it('records a pour event when pouring the selected bottle', () => {
    store.getState().selectBottle('ki')
    store.getState().pourSelected()
    expect(store.getState().pourEvent?.bottleId).toBe('ki')
  })

  it('keeps the previous reaction event when a pour does not match', () => {
    store.getState().addToVessel('hcl')
    store.getState().addToVessel('naoh')
    const event = store.getState().reactionEvent
    expect(event?.reactionId).toBe(1)

    store.getState().addToVessel('zn')
    expect(store.getState().reactionEvent).toBe(event)
  })

  it('adds the indicator without adding it to the vessel', () => {
    store.getState().addIndicator()
    expect(store.getState().indicatorAdded).toBe(true)
    expect(store.getState().indicatorSeq).toBe(1)
    expect(store.getState().contents.has('phenolphthalein')).toBe(false)
    store.getState().addIndicator()
    expect(store.getState().indicatorSeq).toBe(2)
  })

  it('empties the beaker and resets effects, indicator and heating', () => {
    store.getState().addIndicator()
    store.getState().setHeat(true)
    store.getState().advanceHeating(2)
    store.getState().addToVessel('hcl')
    store.getState().addToVessel('naoh')

    store.getState().emptyVessel()
    const state = store.getState()
    expect(state.contents.size).toBe(0)
    expect(state.indicatorAdded).toBe(false)
    expect(state.heatProgress).toBe(0)
    expect(state.heatReady).toBe(false)
    expect(state.reactionEvent).toBeNull()
    expect(state.lastReaction).toBeNull()
  })
})

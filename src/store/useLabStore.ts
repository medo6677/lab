import { create } from 'zustand'
import { Vessel } from '../domain/vessel'
import { evaluate } from '../domain/engine'
import type { EngineResult, FiredResult } from '../domain/engine'
import { reactionVisual } from '../domain/effects'
import {
  playDroplet,
  playEmpty,
  playHeatToggle,
  playPour,
  playReactionSound,
} from '../audio/sfx'

export const HEAT_DURATION_SECONDS = 3

export interface PourEvent {
  bottleId: string
  seq: number
}

export interface ReactionEvent {
  reactionId: number
  toxic: boolean
  seq: number
}

export interface LabState {
  contents: ReadonlySet<string>
  heatOn: boolean
  beakerOnBurner: boolean
  hoveringBurner: boolean
  heatProgress: number
  heatReady: boolean
  indicatorAdded: boolean
  indicatorSeq: number
  lastReaction: EngineResult | null
  pourEvent: PourEvent | null
  reactionEvent: ReactionEvent | null
  selected: string | null
  dragging: string | null
  beakerDragging: boolean
  hoveringBeaker: boolean

  addToVessel(substanceId: string): EngineResult
  pourSelected(): EngineResult | null
  emptyVessel(): void
  loadExperiment(reactants: readonly string[], heatRequired: boolean): EngineResult
  selectBottle(substanceId: string | null): void
  startDrag(substanceId: string): void
  endDrag(): void
  setBeakerDragging(on: boolean): void
  setHoveringBeaker(on: boolean): void
  setHoveringBurner(on: boolean): void
  setBeakerOnBurner(on: boolean): void
  toggleBeakerOnBurner(): void
  toggleHeat(): void
  setHeat(on: boolean): void
  advanceHeating(deltaSeconds: number): void
  addIndicator(): void
}

export function createLabStore() {
  const vessel = new Vessel()
  let pourSeq = 0
  let reactionSeq = 0

  return create<LabState>()((set, get) => {
    const fireInto = (result: FiredResult): ReactionEvent => {
      vessel.clear()
      for (const substanceId of result.substances) {
        vessel.add(substanceId)
      }
      reactionSeq += 1
      playReactionSound(reactionVisual(result.reaction.id).sound)
      return {
        reactionId: result.reaction.id,
        toxic: result.reaction.toxic,
        seq: reactionSeq,
      }
    }

    const commit = (extra: Partial<LabState> = {}): EngineResult => {
      const state = get()
      const heatActive = state.heatOn && state.beakerOnBurner && state.heatReady
      const result = evaluate(vessel.substances(), heatActive)
      const reactionEvent = result.kind === 'fired' ? fireInto(result) : state.reactionEvent
      set({
        contents: vessel.substances(),
        lastReaction: result,
        reactionEvent,
        ...extra,
      })
      return result
    }

    const startPour = (substanceId: string): PourEvent => {
      pourSeq += 1
      playPour()
      return { bottleId: substanceId, seq: pourSeq }
    }

    return {
      contents: new Set<string>(),
      heatOn: false,
      beakerOnBurner: false,
      hoveringBurner: false,
      heatProgress: 0,
      heatReady: false,
      indicatorAdded: false,
      indicatorSeq: 0,
      lastReaction: null,
      pourEvent: null,
      reactionEvent: null,
      selected: null,
      dragging: null,
      beakerDragging: false,
      hoveringBeaker: false,

      addToVessel(substanceId) {
        vessel.add(substanceId)
        return commit({ selected: null, pourEvent: startPour(substanceId) })
      },

      pourSelected() {
        const substanceId = get().selected
        if (substanceId === null) return null
        vessel.add(substanceId)
        return commit({ selected: null, pourEvent: startPour(substanceId) })
      },

      emptyVessel() {
        vessel.clear()
        playEmpty()
        set({
          contents: vessel.substances(),
          lastReaction: null,
          reactionEvent: null,
          selected: null,
          dragging: null,
          hoveringBeaker: false,
          hoveringBurner: false,
          indicatorAdded: false,
          heatProgress: 0,
          heatReady: false,
        })
      },

      loadExperiment(reactants, heatRequired) {
        vessel.clear()
        for (const id of reactants) {
          vessel.add(id)
        }
        const shouldHeat = heatRequired
        if (shouldHeat && !get().heatOn) {
          playHeatToggle(true)
        }
        set({
          contents: vessel.substances(),
          selected: null,
          dragging: null,
          hoveringBeaker: false,
          hoveringBurner: false,
          indicatorAdded: false,
          beakerOnBurner: shouldHeat ? true : get().beakerOnBurner,
          heatOn: shouldHeat ? true : get().heatOn,
          heatProgress: 0,
          heatReady: false,
          lastReaction: null,
          reactionEvent: null,
        })
        const result = evaluate(vessel.substances(), false)
        const reactionEvent = result.kind === 'fired' ? fireInto(result) : null
        set({
          contents: vessel.substances(),
          lastReaction: result,
          reactionEvent,
        })
        return result
      },

      selectBottle(substanceId) {
        set({ selected: substanceId })
      },

      startDrag(substanceId) {
        set({ dragging: substanceId, selected: null })
      },

      endDrag() {
        set({ dragging: null, hoveringBeaker: false })
      },

      setBeakerDragging(on) {
        set({ beakerDragging: on })
      },

      setHoveringBeaker(on) {
        set({ hoveringBeaker: on })
      },

      setHoveringBurner(on) {
        set({ hoveringBurner: on })
      },

      setBeakerOnBurner(on) {
        if (get().beakerOnBurner === on) return
        // Moving the beaker off the flame resets heat progress so it cools down.
        set({
          beakerOnBurner: on,
          hoveringBurner: false,
          heatProgress: on ? get().heatProgress : 0,
          heatReady: on ? get().heatReady : false,
        })
      },

      toggleBeakerOnBurner() {
        get().setBeakerOnBurner(!get().beakerOnBurner)
      },

      toggleHeat() {
        get().setHeat(!get().heatOn)
      },

      setHeat(on) {
        if (get().heatOn === on) return
        playHeatToggle(on)
        set({ heatOn: on, heatProgress: 0, heatReady: false })
      },

      advanceHeating(deltaSeconds) {
        const state = get()
        // Realistic physics: the beaker only heats when BOTH the flame is on AND it sits on the burner.
        if (!state.heatOn || !state.beakerOnBurner || state.heatReady) return
        if (!Number.isFinite(deltaSeconds) || deltaSeconds <= 0) return

        const progress = Math.min(
          1,
          state.heatProgress + deltaSeconds / HEAT_DURATION_SECONDS,
        )
        if (progress < 1) {
          set({ heatProgress: progress })
          return
        }

        set({ heatProgress: 1, heatReady: true })
        const result = evaluate(vessel.substances(), true)
        if (result.kind !== 'fired') return
        const reactionEvent = fireInto(result)
        set({
          contents: vessel.substances(),
          lastReaction: result,
          reactionEvent,
        })
      },

      addIndicator() {
        playDroplet()
        set((state) => ({
          indicatorAdded: true,
          indicatorSeq: state.indicatorSeq + 1,
        }))
      },
    }
  })
}

export const useLabStore = createLabStore()

export function substanceColor(id: string): string {
  const colors: Record<string, string> = {
    hcl: '#f1f5f9',
    naoh: '#f1f5f9',
    nacl: '#f1f5f9',
    h2o: '#f1f5f9',
    agno3: '#f1f5f9',
    agcl: '#f8fafc',
    nano3: '#f1f5f9',
    zn: '#94a3b8',
    zncl2: '#f1f5f9',
    h2: '#f1f5f9',
    cuso4: '#3b82f6',
    cuoh2: '#3b82f6',
    na2so4: '#f1f5f9',
    cuo: '#0f172a',
    caco3: '#f8fafc',
    cacl2: '#f1f5f9',
    co2: '#f1f5f9',
    pbno32: '#f1f5f9',
    ki: '#f1f5f9',
    pbi2: '#facc15',
    kno3: '#f1f5f9',
    bacl2: '#f1f5f9',
    baso4: '#f8fafc',
    fecl3: '#b45309',
    feoh3: '#b91c1c',
    nahco3: '#f8fafc',
    cuso4_5h2o: '#3b82f6',
    cuso4_anhydrous: '#f8fafc',
    phenolphthalein: '#f1f5f9',
  }
  return colors[id] ?? '#94a3b8'
}

import { create } from 'zustand'
import { LAB_CHALLENGES } from './challenges'

const STORAGE_KEY = 'vcl_completed_challenges_v1'

function loadCompleted(): ReadonlySet<number> {
  try {
    if (typeof window === 'undefined' || window.localStorage === undefined) {
      return new Set<number>()
    }
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return new Set<number>()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set<number>()
    return new Set(parsed.filter((item): item is number => typeof item === 'number'))
  } catch {
    return new Set<number>()
  }
}

function saveCompleted(ids: ReadonlySet<number>): void {
  try {
    if (typeof window === 'undefined' || window.localStorage === undefined) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

interface ChallengesState {
  completed: ReadonlySet<number>
  checkReaction: (reactionId: number) => void
  resetChallenges: () => void
}

export const useChallengesStore = create<ChallengesState>()((set, get) => ({
  completed: loadCompleted(),
  checkReaction: (reactionId) => {
    const matched = LAB_CHALLENGES.filter((c) => c.reactionId === reactionId)
    if (matched.length === 0) return
    const current = get().completed
    let changed = false
    const next = new Set(current)
    for (const c of matched) {
      if (!next.has(c.id)) {
        next.add(c.id)
        changed = true
      }
    }
    if (!changed) return
    saveCompleted(next)
    set({ completed: next })
  },
  resetChallenges: () => {
    const next = new Set<number>()
    saveCompleted(next)
    set({ completed: next })
  },
}))

import { create } from 'zustand'

const STORAGE_KEY = 'vcl_discovered_reactions_v1'

function loadDiscovered(): ReadonlySet<number> {
  try {
    if (typeof window === 'undefined' || window.localStorage === undefined) {
      return new Set<number>()
    }
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (raw === null) return new Set<number>()
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return new Set<number>()
    const ids = parsed.filter((value): value is number => typeof value === 'number')
    return new Set<number>(ids)
  } catch {
    return new Set<number>()
  }
}

function saveDiscovered(ids: ReadonlySet<number>): void {
  try {
    if (typeof window === 'undefined' || window.localStorage === undefined) return
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Ignore storage quota or privacy-mode errors.
  }
}

interface DiscoveredState {
  discovered: ReadonlySet<number>
  markDiscovered: (reactionId: number) => void
  resetDiscovered: () => void
}

export const useDiscoveredStore = create<DiscoveredState>()((set, get) => ({
  discovered: loadDiscovered(),
  markDiscovered: (reactionId) => {
    const current = get().discovered
    if (current.has(reactionId)) return
    const next = new Set(current)
    next.add(reactionId)
    saveDiscovered(next)
    set({ discovered: next })
  },
  resetDiscovered: () => {
    const next = new Set<number>()
    saveDiscovered(next)
    set({ discovered: next })
  },
}))

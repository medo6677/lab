import { create } from 'zustand'
import type { Vec3 } from '../scene/layout'

interface ARPlacementState {
  placed: boolean
  surfaceFound: boolean
  placedPosition: Vec3
  placedYaw: number
  placeRequestSeq: number
  setSurfaceFound: (found: boolean) => void
  placeAt: (position: Vec3, yaw: number) => void
  requestPlace: () => void
  resetPlacement: () => void
}

export const useARStore = create<ARPlacementState>()((set) => ({
  placed: false,
  surfaceFound: false,
  placedPosition: [0, 0, 0],
  placedYaw: 0,
  placeRequestSeq: 0,
  setSurfaceFound: (found) => set({ surfaceFound: found }),
  placeAt: (position, yaw) => set({ placed: true, placedPosition: position, placedYaw: yaw }),
  requestPlace: () => set((state) => ({ placeRequestSeq: state.placeRequestSeq + 1 })),
  resetPlacement: () => set({ placed: false, surfaceFound: false }),
}))

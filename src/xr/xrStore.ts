import { createXRStore } from '@react-three/xr'

export const xrStore = createXRStore({
  offerSession: false,
  emulate: false,
  hitTest: true,
  domOverlay: true,
  anchors: true,
  handTracking: false,
  meshDetection: false,
  planeDetection: false,
  layers: false,
})

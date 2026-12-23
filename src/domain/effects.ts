export type GasLevel = 'none' | 'steady' | 'strong' | 'fizz'
export type SolidPattern = 'none' | 'curdy' | 'fine' | 'gel' | 'powder'
export type SoundCue = 'exothermic' | 'precipitate' | 'gas' | 'steam'

export interface ReactionVisual {
  gas: GasLevel
  foam: boolean
  steam: boolean
  exothermic: boolean
  heatRequired: boolean
  solidColor: string | null
  solidPattern: SolidPattern
  flash: string | null
  sound: SoundCue
}

const REACTION_VISUALS: Record<number, ReactionVisual> = {
  1: {
    gas: 'none',
    foam: false,
    steam: true,
    exothermic: true,
    heatRequired: false,
    solidColor: null,
    solidPattern: 'none',
    flash: '#fb923c',
    sound: 'exothermic',
  },
  2: {
    gas: 'none',
    foam: false,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: '#f8fafc',
    solidPattern: 'curdy',
    flash: '#e2e8f0',
    sound: 'precipitate',
  },
  3: {
    gas: 'strong',
    foam: false,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: null,
    solidPattern: 'none',
    flash: null,
    sound: 'gas',
  },
  4: {
    gas: 'none',
    foam: false,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: '#3b82f6',
    solidPattern: 'gel',
    flash: '#60a5fa',
    sound: 'precipitate',
  },
  5: {
    gas: 'none',
    foam: false,
    steam: true,
    exothermic: false,
    heatRequired: true,
    solidColor: '#0f172a',
    solidPattern: 'powder',
    flash: '#f97316',
    sound: 'steam',
  },
  6: {
    gas: 'steady',
    foam: true,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: null,
    solidPattern: 'none',
    flash: null,
    sound: 'gas',
  },
  7: {
    gas: 'none',
    foam: false,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: '#facc15',
    solidPattern: 'fine',
    flash: '#fde047',
    sound: 'precipitate',
  },
  8: {
    gas: 'none',
    foam: false,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: '#f8fafc',
    solidPattern: 'fine',
    flash: null,
    sound: 'precipitate',
  },
  9: {
    gas: 'none',
    foam: false,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: '#b91c1c',
    solidPattern: 'curdy',
    flash: '#f97316',
    sound: 'precipitate',
  },
  10: {
    gas: 'fizz',
    foam: true,
    steam: false,
    exothermic: false,
    heatRequired: false,
    solidColor: null,
    solidPattern: 'none',
    flash: null,
    sound: 'gas',
  },
  11: {
    gas: 'none',
    foam: false,
    steam: true,
    exothermic: false,
    heatRequired: true,
    solidColor: '#f8fafc',
    solidPattern: 'powder',
    flash: '#f97316',
    sound: 'steam',
  },
}

export function reactionVisual(reactionId: number): ReactionVisual {
  return REACTION_VISUALS[reactionId]
}

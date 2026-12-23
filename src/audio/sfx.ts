import type { SoundCue } from '../domain/effects'

interface AudioBus {
  context: AudioContext
  master: GainNode
}

interface ToneOptions {
  freq: number
  endFreq?: number
  type?: OscillatorType
  delay?: number
  duration: number
  gain: number
  attack?: number
}

interface NoiseOptions {
  delay?: number
  duration: number
  gain: number
  filterType: BiquadFilterType
  freq: number
  endFreq?: number
  q?: number
  attack?: number
}

const MUTE_STORAGE_KEY = 'vcl_audio_muted_v1'

function loadMuted(): boolean {
  try {
    if (typeof window === 'undefined' || window.localStorage === undefined) return false
    return window.localStorage.getItem(MUTE_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

let bus: AudioBus | null = null
let unavailable = false
let muted = loadMuted()

export function isMuted(): boolean {
  return muted
}

export function setMuted(on: boolean): void {
  muted = on
  try {
    if (typeof window !== 'undefined' && window.localStorage !== undefined) {
      window.localStorage.setItem(MUTE_STORAGE_KEY, on ? '1' : '0')
    }
  } catch {
    // Ignore storage errors.
  }
}

export function toggleMuted(): boolean {
  setMuted(!muted)
  return muted
}

function getBus(): AudioBus | null {
  if (muted || unavailable || typeof window === 'undefined') return null

  if (bus === null) {
    try {
      if (typeof window.AudioContext !== 'function') {
        unavailable = true
        return null
      }
      const context = new window.AudioContext()
      const master = context.createGain()
      master.gain.value = 0.55
      master.connect(context.destination)
      bus = { context, master }
    } catch {
      unavailable = true
      return null
    }
  }

  if (bus.context.state === 'suspended') {
    void bus.context.resume().catch(() => undefined)
  }
  return bus
}

function playTone(audio: AudioBus, options: ToneOptions): void {
  const { context, master } = audio
  const start = context.currentTime + (options.delay ?? 0)
  const end = start + options.duration
  const attack = Math.min(options.attack ?? 0.012, options.duration * 0.5)

  try {
    const oscillator = context.createOscillator()
    oscillator.type = options.type ?? 'sine'
    oscillator.frequency.setValueAtTime(Math.max(1, options.freq), start)
    if (options.endFreq !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(1, options.endFreq),
        end,
      )
    }

    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0.0001, start)
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain), start + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)

    oscillator.connect(envelope)
    envelope.connect(master)
    oscillator.onended = () => {
      oscillator.disconnect()
      envelope.disconnect()
    }
    oscillator.start(start)
    oscillator.stop(end + 0.03)
  } catch {
    // Audio is a nicety; never break an interaction because of it.
  }
}

function playNoise(audio: AudioBus, options: NoiseOptions): void {
  const { context, master } = audio
  const start = context.currentTime + (options.delay ?? 0)
  const end = start + options.duration
  const attack = Math.min(options.attack ?? 0.02, options.duration * 0.5)

  try {
    const sampleCount = Math.max(1, Math.floor(context.sampleRate * options.duration))
    const buffer = context.createBuffer(1, sampleCount, context.sampleRate)
    const samples = buffer.getChannelData(0)
    for (let i = 0; i < sampleCount; i++) {
      samples[i] = Math.random() * 2 - 1
    }

    const source = context.createBufferSource()
    source.buffer = buffer

    const filter = context.createBiquadFilter()
    filter.type = options.filterType
    filter.Q.value = options.q ?? 1
    filter.frequency.setValueAtTime(Math.max(10, options.freq), start)
    if (options.endFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(
        Math.max(10, options.endFreq),
        end,
      )
    }

    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0.0001, start)
    envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain), start + attack)
    envelope.gain.exponentialRampToValueAtTime(0.0001, end)

    source.connect(filter)
    filter.connect(envelope)
    envelope.connect(master)
    source.onended = () => {
      source.disconnect()
      filter.disconnect()
      envelope.disconnect()
    }
    source.start(start)
    source.stop(end + 0.03)
  } catch {
    // Audio is a nicety; never break an interaction because of it.
  }
}

export function playPour(delay = 0): void {
  const audio = getBus()
  if (audio === null) return
  playNoise(audio, {
    delay,
    duration: 0.5,
    gain: 0.08,
    filterType: 'bandpass',
    freq: 420,
    endFreq: 920,
    q: 1.4,
    attack: 0.09,
  })
  playTone(audio, {
    delay: delay + 0.08,
    freq: 240,
    endFreq: 170,
    duration: 0.16,
    gain: 0.05,
    type: 'triangle',
  })
  playTone(audio, {
    delay: delay + 0.26,
    freq: 265,
    endFreq: 185,
    duration: 0.14,
    gain: 0.04,
    type: 'triangle',
  })
}

export function playReactionSound(cue: SoundCue, delay = 0.22): void {
  const audio = getBus()
  if (audio === null) return

  switch (cue) {
    case 'exothermic':
      playNoise(audio, {
        delay,
        duration: 0.65,
        gain: 0.07,
        filterType: 'lowpass',
        freq: 480,
        endFreq: 1800,
        attack: 0.12,
      })
      playTone(audio, {
        delay,
        freq: 150,
        endFreq: 235,
        duration: 0.5,
        gain: 0.06,
        type: 'triangle',
      })
      break
    case 'precipitate':
      playNoise(audio, {
        delay,
        duration: 0.32,
        gain: 0.035,
        filterType: 'highpass',
        freq: 1800,
        attack: 0.05,
      })
      for (let i = 0; i < 3; i++) {
        playTone(audio, {
          delay: delay + i * 0.09,
          freq: 900 - i * 140,
          endFreq: 700 - i * 100,
          duration: 0.12,
          gain: 0.035,
        })
      }
      break
    case 'gas':
      playNoise(audio, {
        delay,
        duration: 0.6,
        gain: 0.045,
        filterType: 'bandpass',
        freq: 600,
        endFreq: 1100,
        q: 0.8,
        attack: 0.08,
      })
      for (let i = 0; i < 7; i++) {
        const base = 280 + ((i * 97) % 240)
        playTone(audio, {
          delay: delay + 0.04 + i * 0.085,
          freq: base,
          endFreq: base * 1.8,
          duration: 0.09,
          gain: 0.045,
        })
      }
      break
    case 'steam':
      playNoise(audio, {
        delay,
        duration: 0.75,
        gain: 0.06,
        filterType: 'highpass',
        freq: 1400,
        endFreq: 3200,
        attack: 0.15,
      })
      playTone(audio, {
        delay,
        freq: 130,
        endFreq: 105,
        duration: 0.45,
        gain: 0.055,
        type: 'triangle',
      })
      break
  }
}

export function playHeatToggle(on: boolean): void {
  const audio = getBus()
  if (audio === null) return
  playNoise(audio, {
    duration: 0.24,
    gain: 0.05,
    filterType: 'bandpass',
    freq: on ? 300 : 720,
    endFreq: on ? 920 : 240,
    q: 2,
    attack: on ? 0.1 : 0.01,
  })
  playTone(audio, {
    freq: on ? 180 : 245,
    endFreq: on ? 265 : 150,
    duration: 0.2,
    gain: 0.05,
    type: 'triangle',
  })
}

export function playDroplet(): void {
  const audio = getBus()
  if (audio === null) return
  playTone(audio, { freq: 720, endFreq: 1320, duration: 0.09, gain: 0.05 })
  playTone(audio, { delay: 0.07, freq: 1320, endFreq: 880, duration: 0.1, gain: 0.035 })
}

export function playEmpty(): void {
  const audio = getBus()
  if (audio === null) return
  playNoise(audio, {
    duration: 0.45,
    gain: 0.06,
    filterType: 'bandpass',
    freq: 700,
    endFreq: 180,
    q: 1.2,
    attack: 0.04,
  })
  playTone(audio, {
    freq: 210,
    endFreq: 120,
    duration: 0.3,
    gain: 0.04,
    type: 'triangle',
  })
}

import { afterEach, describe, expect, it, vi } from 'vitest'
import type { SoundCue } from '../domain/effects'

class FakeParam {
  value = 0
  setValueAtTime(value: number): void {
    this.value = value
  }
  exponentialRampToValueAtTime(value: number): void {
    this.value = value
  }
}

class FakeNode {
  connections = 0
  disconnections = 0
  connect(): void {
    this.connections += 1
  }
  disconnect(): void {
    this.disconnections += 1
  }
}

class FakeOscillator extends FakeNode {
  type: OscillatorType = 'sine'
  frequency = new FakeParam()
  started = 0
  stopped = 0
  onended: (() => void) | null = null
  start(): void {
    this.started += 1
  }
  stop(): void {
    this.stopped += 1
  }
}

class FakeBufferSource extends FakeNode {
  buffer: { getChannelData(): Float32Array } | null = null
  started = 0
  stopped = 0
  onended: (() => void) | null = null
  start(): void {
    this.started += 1
  }
  stop(): void {
    this.stopped += 1
  }
}

class FakeFilter extends FakeNode {
  type: BiquadFilterType = 'lowpass'
  Q = new FakeParam()
  frequency = new FakeParam()
}

class FakeGain extends FakeNode {
  gain = new FakeParam()
}

class FakeAudioContext {
  static instances: FakeAudioContext[] = []
  currentTime = 0
  sampleRate = 48000
  state: AudioContextState = 'running'
  destination = new FakeNode()
  resumed = 0
  oscillators: FakeOscillator[] = []
  sources: FakeBufferSource[] = []
  filters: FakeFilter[] = []
  gains: FakeGain[] = []

  constructor() {
    FakeAudioContext.instances.push(this)
  }

  resume(): Promise<void> {
    this.resumed += 1
    this.state = 'running'
    return Promise.resolve()
  }

  createGain(): FakeGain {
    const node = new FakeGain()
    this.gains.push(node)
    return node
  }

  createOscillator(): FakeOscillator {
    const node = new FakeOscillator()
    this.oscillators.push(node)
    return node
  }

  createBuffer(_channels: number, length: number): { getChannelData(): Float32Array } {
    const data = new Float32Array(length)
    return { getChannelData: () => data }
  }

  createBufferSource(): FakeBufferSource {
    const node = new FakeBufferSource()
    this.sources.push(node)
    return node
  }

  createBiquadFilter(): FakeFilter {
    const node = new FakeFilter()
    this.filters.push(node)
    return node
  }
}

async function loadSfx() {
  vi.resetModules()
  return import('./sfx')
}

function stubAudio() {
  FakeAudioContext.instances = []
  vi.stubGlobal('window', { AudioContext: FakeAudioContext })
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('sound effects with the Web Audio API', () => {
  it('does nothing without throwing outside a browser', async () => {
    vi.stubGlobal('window', undefined)
    const sfx = await loadSfx()

    expect(() => sfx.playPour()).not.toThrow()
    expect(() => sfx.playReactionSound('gas')).not.toThrow()
    expect(() => sfx.playHeatToggle(true)).not.toThrow()
    expect(() => sfx.playDroplet()).not.toThrow()
    expect(() => sfx.playEmpty()).not.toThrow()
  })

  it('plays a pour sound with filtered noise and short tones', async () => {
    stubAudio()
    const sfx = await loadSfx()

    sfx.playPour()

    expect(FakeAudioContext.instances).toHaveLength(1)
    const context = FakeAudioContext.instances[0]
    expect(context.gains.length).toBeGreaterThan(1)
    expect(context.filters).toHaveLength(1)
    expect(context.filters[0].type).toBe('bandpass')
    expect(context.sources).toHaveLength(1)
    expect(context.sources[0].started).toBe(1)
    expect(context.oscillators).toHaveLength(2)
    expect(context.oscillators.every((osc) => osc.started === 1)).toBe(true)
  })

  it('plays a distinct short cue for every reaction sound type', async () => {
    stubAudio()
    const sfx = await loadSfx()
    const cues: SoundCue[] = ['exothermic', 'precipitate', 'gas', 'steam']

    sfx.playPour()
    const context = FakeAudioContext.instances[0]
    for (const cue of cues) {
      const beforeOscillators = context.oscillators.length
      const beforeSources = context.sources.length
      sfx.playReactionSound(cue)
      expect(context.oscillators.length).toBeGreaterThan(beforeOscillators)
      expect(context.sources.length).toBeGreaterThan(beforeSources)
    }
  })

  it('reuses one audio context for later sounds', async () => {
    stubAudio()
    const sfx = await loadSfx()

    sfx.playPour()
    sfx.playDroplet()
    sfx.playDroplet()

    expect(FakeAudioContext.instances).toHaveLength(1)
  })

  it('resumes a suspended context before playing', async () => {
    stubAudio()
    const sfx = await loadSfx()
    sfx.playPour()
    const context = FakeAudioContext.instances[0]
    context.state = 'suspended'

    sfx.playEmpty()
    await Promise.resolve()

    expect(context.resumed).toBe(1)
  })

  it('keeps working when audio is blocked by the browser', async () => {
    vi.stubGlobal('window', {
      AudioContext: class {
        constructor() {
          throw new Error('blocked')
        }
      },
    })
    const sfx = await loadSfx()

    expect(() => sfx.playPour()).not.toThrow()
    expect(() => sfx.playReactionSound('steam')).not.toThrow()
    expect(() => sfx.playHeatToggle(false)).not.toThrow()
    expect(() => sfx.playDroplet()).not.toThrow()
  })
})

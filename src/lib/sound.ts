let audioContext: AudioContext | null = null
let soundEnabled = true

export function setSoundEnabled(value: boolean): void {
  soundEnabled = value
}

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext
    if (!AudioContextClass) return null
    audioContext = new AudioContextClass()
  }
  if (audioContext.state === 'suspended') {
    void audioContext.resume()
  }
  return audioContext
}

function tone(
  frequency: number,
  duration: number,
  gainValue: number,
  type: OscillatorType = 'sine',
  endFrequency?: number,
): void {
  if (!soundEnabled) return
  const context = getContext()
  if (!context) return

  const oscillator = context.createOscillator()
  const gain = context.createGain()
  const now = context.currentTime
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, now)
  if (endFrequency) {
    oscillator.frequency.exponentialRampToValueAtTime(
      Math.max(20, endFrequency),
      now + duration,
    )
  }
  gain.gain.setValueAtTime(gainValue, now)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
  oscillator.connect(gain)
  gain.connect(context.destination)
  oscillator.start(now)
  oscillator.stop(now + duration)
}

export function playStoneSound(): void {
  tone(190, 0.06, 0.035, 'triangle', 90)
  tone(620, 0.025, 0.012, 'square', 340)
}

export function playCaptureSound(): void {
  tone(130, 0.12, 0.05, 'triangle', 55)
  window.setTimeout(() => tone(90, 0.1, 0.03, 'sine', 50), 45)
}

export function playInvalidSound(): void {
  tone(150, 0.1, 0.03, 'sawtooth', 110)
}

export function playSuccessSound(): void {
  tone(523.25, 0.16, 0.025, 'sine')
  window.setTimeout(() => tone(659.25, 0.18, 0.022, 'sine'), 90)
  window.setTimeout(() => tone(783.99, 0.26, 0.018, 'sine'), 180)
}

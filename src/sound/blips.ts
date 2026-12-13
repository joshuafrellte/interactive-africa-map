const MUTE_KEY = 'africa-map-muted'

let audio: AudioContext | null = null
let muted = false

try {
  muted = localStorage.getItem(MUTE_KEY) === '1'
} catch {
  muted = false
}

export function readMuted(): boolean {
  return muted
}

export function applyMute(next: boolean) {
  muted = next
  try {
    localStorage.setItem(MUTE_KEY, next ? '1' : '0')
  } catch {
    // The choice still applies for this visit.
  }
}

function quiet(): boolean {
  return muted || window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function context(): AudioContext | null {
  if (quiet()) return null
  audio ??= new AudioContext()
  return audio
}

function tone(ctx: AudioContext, frequency: number, start: number, duration: number) {
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'square'
  osc.frequency.setValueAtTime(frequency, start)
  gain.gain.setValueAtTime(0.06, start)
  gain.gain.setValueAtTime(0.06, start + duration - 0.012)
  gain.gain.linearRampToValueAtTime(0, start + duration)
  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(start)
  osc.stop(start + duration)
}

function blip(notes: number[]) {
  const ctx = context()
  if (!ctx) return
  void ctx.resume()
  const start = ctx.currentTime
  notes.forEach((frequency, index) => {
    tone(ctx, frequency, start + index * 0.07, 0.06)
  })
}

export function playTick() {
  const ctx = context()
  if (!ctx) return
  void ctx.resume()
  tone(ctx, 140, ctx.currentTime, 0.05)
}

export function playConfirm() {
  blip([660, 880])
}

export function playWrong() {
  blip([196, 146])
}

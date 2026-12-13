let audio: AudioContext | null = null

function quiet(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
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

export function playConfirm() {
  blip([660, 880])
}

export function playWrong() {
  blip([196, 146])
}

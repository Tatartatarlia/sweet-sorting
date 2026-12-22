let ctx: AudioContext | null = null

function audio(): AudioContext | null {
  if (typeof window === 'undefined') return null
  if (!ctx) {
    const Ctor = window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return null
    ctx = new Ctor()
  }
  if (ctx.state === 'suspended') void ctx.resume()
  return ctx
}

function tone(freq: number, duration: number, type: OscillatorType, gain = 0.05, delay = 0) {
  const ac = audio()
  if (!ac) return
  const osc = ac.createOscillator()
  const amp = ac.createGain()
  osc.type = type
  osc.frequency.value = freq
  amp.gain.value = gain
  osc.connect(amp)
  amp.connect(ac.destination)
  const start = ac.currentTime + delay
  osc.start(start)
  amp.gain.setValueAtTime(gain, start)
  amp.gain.exponentialRampToValueAtTime(0.001, start + duration)
  osc.stop(start + duration + 0.02)
}

export const sfx = {
  pick() {
    tone(520, 0.08, 'triangle', 0.04)
  },
  drop() {
    tone(340, 0.1, 'sine', 0.05)
  },
  match() {
    tone(660, 0.12, 'triangle', 0.05)
    tone(880, 0.16, 'triangle', 0.04, 0.08)
    tone(1174, 0.2, 'sine', 0.035, 0.16)
  },
  win() {
    tone(523, 0.14, 'triangle', 0.05)
    tone(659, 0.14, 'triangle', 0.05, 0.12)
    tone(784, 0.14, 'triangle', 0.05, 0.24)
    tone(1046, 0.28, 'sine', 0.045, 0.36)
  },
  lose() {
    tone(300, 0.18, 'sawtooth', 0.03)
    tone(220, 0.28, 'sawtooth', 0.03, 0.14)
  },
  invalid() {
    tone(180, 0.12, 'square', 0.025)
  },
}

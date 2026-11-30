const STORAGE_KEY = 'portfolio-sound-enabled'

let audioCtx = null
let enabled = false

try {
  enabled = window.localStorage.getItem(STORAGE_KEY) === 'true'
} catch {
  enabled = false
}

function getContext() {
  if (typeof window === 'undefined') return null
  const Ctx = window.AudioContext || window.webkitAudioContext
  if (!Ctx) return null
  if (!audioCtx) {
    audioCtx = new Ctx()
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {})
  }
  return audioCtx
}

export function isSoundEnabled() {
  return enabled
}

export function setSoundEnabled(next) {
  enabled = Boolean(next)
  try {
    window.localStorage.setItem(STORAGE_KEY, String(enabled))
  } catch {
    // ignore storage errors
  }
  if (enabled) {
    playClick()
  }
  return enabled
}

export function toggleSound() {
  return setSoundEnabled(!enabled)
}

export function playHover() {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'sine'
  osc.frequency.setValueAtTime(640, now)
  osc.frequency.exponentialRampToValueAtTime(920, now + 0.035)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.022, now + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.04)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.045)
}

export function playClick() {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()

  osc.type = 'triangle'
  osc.frequency.setValueAtTime(420, now)
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.045)

  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.04, now + 0.006)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05)

  osc.connect(gain)
  gain.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.055)
}

export function playCurtain() {
  if (!enabled) return
  const ctx = getContext()
  if (!ctx) return
  const now = ctx.currentTime
  const duration = 0.32
  const bufferSize = Math.floor(ctx.sampleRate * duration)
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < bufferSize; i += 1) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize)
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const filter = ctx.createBiquadFilter()
  filter.type = 'bandpass'
  filter.frequency.setValueAtTime(320, now)
  filter.frequency.exponentialRampToValueAtTime(1350, now + duration)
  filter.Q.value = 1.6

  const gain = ctx.createGain()
  gain.gain.setValueAtTime(0.0001, now)
  gain.gain.linearRampToValueAtTime(0.032, now + 0.06)
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

  noise.connect(filter)
  filter.connect(gain)
  gain.connect(ctx.destination)
  noise.start(now)
  noise.stop(now + duration + 0.02)
}

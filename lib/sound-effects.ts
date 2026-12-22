"use client"

const SOUND_STORAGE_KEY = "ai-doc-sound-v1"

let sharedCtx: AudioContext | null = null

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!sharedCtx) {
    try {
      sharedCtx = new Ctor()
    } catch {
      return null
    }
  }
  if (sharedCtx.state === "suspended") {
    sharedCtx.resume().catch(() => {})
  }
  return sharedCtx
}

export function isSoundEnabled(): boolean {
  if (typeof window === "undefined") return true
  try {
    const raw = window.localStorage.getItem(SOUND_STORAGE_KEY)
    return raw !== "0"
  } catch {
    return true
  }
}

export function setSoundEnabled(enabled: boolean): void {
  if (typeof window === "undefined") return
  try {
    window.localStorage.setItem(SOUND_STORAGE_KEY, enabled ? "1" : "0")
  } catch {}
}

/** Play a soft crystalline liquid-glass tap sound (non-blocking, zero external audio assets). */
export function playGlassTap(): void {
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const harmonic = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = "sine"
    osc.frequency.setValueAtTime(640, now)
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.035)

    harmonic.type = "triangle"
    harmonic.frequency.setValueAtTime(1280, now)
    harmonic.frequency.exponentialRampToValueAtTime(1520, now + 0.03)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.045, now + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068)

    osc.connect(gain)
    harmonic.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    harmonic.start(now)
    osc.stop(now + 0.072)
    harmonic.stop(now + 0.072)
  } catch {}
}

/** Play a crisp pitch-shifted toggle click for switches, checkboxes, and theme/sound buttons. */
export function playSwitchClick(active = true): void {
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "sine"
    osc.frequency.setValueAtTime(active ? 520 : 430, now)
    osc.frequency.exponentialRampToValueAtTime(active ? 860 : 310, now + 0.045)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.048, now + 0.005)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.065)
  } catch {}
}

/** Play a warm rising two-note clinical chime on booking confirmation, analysis, or slide unlock. */
export function playSuccessChime(): void {
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    const now = ctx.currentTime
    const notes = [587.33, 880] // D5 -> A5 pleasant fifth
    notes.forEach((freq, idx) => {
      const start = now + idx * 0.07
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = "sine"
      osc.frequency.setValueAtTime(freq, start)

      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.linearRampToValueAtTime(0.045, start + 0.01)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.22)

      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.23)
    })
  } catch {}
}

/** Play a soft muted notice tone for validation or clinical alerts. */
export function playSoftAlert(): void {
  if (!isSoundEnabled()) return
  const ctx = getAudioContext()
  if (!ctx) return
  try {
    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "triangle"
    osc.frequency.setValueAtTime(280, now)
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.11)

    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(0.05, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)

    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.14)
  } catch {}
}

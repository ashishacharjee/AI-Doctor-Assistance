"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { BrandLogo } from "@/components/brand-logo"
import { playGlassTap } from "@/lib/sound-effects"

const GREETINGS = [
  { text: "Hello", lang: "English" },
  { text: "नमस्ते", lang: "हिन्दी" },
  { text: "নমস্কার", lang: "বাংলা" },
  { text: "வணக்கம்", lang: "தமிழ்" },
  { text: "నమస్కారం", lang: "తెలుగు" },
  { text: "ನಮಸ್ಕಾರ", lang: "ಕನ್ನಡ" },
  { text: "നമസ്കാരം", lang: "മലയാളം" },
  { text: "سلام", lang: "اردو" },
  { text: "Bonjour", lang: "Français" },
  { text: "Welcome to AI Doctor Assistance", lang: "Clinical Guidance • India" },
] as const

export function WordsPreloader({
  onComplete,
}: {
  onComplete?: () => void
}) {
  const [index, setIndex] = useState(0)
  const [exiting, setExiting] = useState(false)
  const completeRef = useRef(onComplete)
  completeRef.current = onComplete
  const finishedRef = useRef(false)

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true
    setExiting(true)
  }, [])

  // Stable timer loop (total wall-clock ~1.75s, immune to parent re-renders)
  useEffect(() => {
    const start = performance.now()
    const thresholds = [0, 210, 320, 430, 540, 650, 760, 870, 980, 1100]
    const exitAt = 1620
    let rafId = 0

    const tick = () => {
      if (finishedRef.current) return
      const elapsed = performance.now() - start
      if (elapsed >= exitAt) {
        finish()
        return
      }
      let nextIdx = 0
      for (let i = thresholds.length - 1; i >= 0; i--) {
        if (elapsed >= thresholds[i]) {
          nextIdx = i
          break
        }
      }
      setIndex((prev) => (prev === nextIdx ? prev : nextIdx))
      rafId = window.requestAnimationFrame(tick)
    }

    rafId = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(rafId)
  }, [finish])

  useEffect(() => {
    if (!exiting) return
    const timer = window.setTimeout(() => {
      completeRef.current?.()
    }, 260)
    return () => window.clearTimeout(timer)
  }, [exiting])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter" || e.key === " ") {
        finish()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [finish])

  const current = GREETINGS[index]
  const isWelcome = index === GREETINGS.length - 1
  const progressPct = Math.round(((index + 1) / GREETINGS.length) * 100)

  return (
    <div
      role="status"
      aria-label="Welcome greeting animation"
      style={{
        transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out",
        transform: exiting ? "translate3d(0, -100%, 0)" : "translate3d(0, 0, 0)",
        opacity: exiting ? 0 : 1,
      }}
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center overflow-hidden bg-[#070b0f] px-5 text-white will-change-transform"
    >
      {/* Lightweight CSS radial aura (zero blur-filter stalls) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 left-[12%] h-72 w-72 rounded-full opacity-35"
        style={{ background: "radial-gradient(circle, rgba(20,184,166,0.5) 0%, transparent 70%)" }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 right-[12%] h-72 w-72 rounded-full opacity-30"
        style={{ background: "radial-gradient(circle, rgba(2,132,199,0.5) 0%, transparent 70%)" }}
      />

      {/* Frosted Obsidian Card */}
      <div className="relative z-10 flex w-full max-w-xl flex-col items-center rounded-[28px] border border-white/15 bg-white/[0.06] px-5 py-8 text-center shadow-[0_24px_80px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.2)] sm:px-9 sm:py-11">
        <div className="mb-4 flex items-center gap-2.5 rounded-full border border-teal-400/30 bg-teal-400/10 px-3.5 py-1.5 text-xs font-medium text-teal-200">
          <span className="flex size-5 items-center justify-center text-[#2dd4bf]">
            <BrandLogo className="size-full" />
          </span>
          <span>{current.lang}</span>
        </div>

        <div className="flex min-h-[5rem] w-full items-center justify-center sm:min-h-[6rem]">
          <p
            key={current.text}
            className={
              isWelcome
                ? "preloader-word-in font-serif text-2xl leading-tight tracking-tight text-balance text-white sm:text-4xl md:text-[42px]"
                : "preloader-word-in text-3xl font-semibold tracking-tight text-white sm:text-5xl md:text-6xl"
            }
          >
            {current.text}
          </p>
        </div>

        {/* Liquid Progress Bar + Skip */}
        <div className="mt-6 flex w-full max-w-xs items-center gap-3">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full rounded-full bg-gradient-to-r from-teal-400 via-sky-400 to-emerald-300 transition-[width] duration-100 ease-out"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <button
            type="button"
            onClick={() => {
              playGlassTap()
              finish()
            }}
            className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-3 py-1 text-[11px] font-medium text-white/85 transition-colors hover:bg-white/20 hover:text-white"
          >
            Skip
          </button>
        </div>
      </div>
    </div>
  )
}

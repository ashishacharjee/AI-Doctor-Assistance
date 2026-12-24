"use client"

import React, { useCallback, useEffect, useRef, useState } from "react"
import { ArchitecturalGrid } from "@/components/architectural-grid"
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
  { text: "Welcome to AI Doctor Assistance", lang: "Clinical Intelligence • India" },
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

  // Stable timer loop (~1.85s total wall-clock, immune to parent re-renders)
  useEffect(() => {
    const start = performance.now()
    const thresholds = [0, 200, 310, 420, 530, 640, 750, 860, 970, 1100]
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
  const progressRatio = (index + 1) / GREETINGS.length

  return (
    <div
      role="status"
      aria-label="Welcome greeting animation"
      data-glass-skip=""
      style={{
        transition: "transform 260ms cubic-bezier(0.22, 1, 0.36, 1), opacity 240ms ease-out",
        transform: exiting ? "translate3d(0, -14px, 0)" : "translate3d(0, 0, 0)",
        opacity: exiting ? 0 : 1,
      }}
      className="fixed inset-0 z-[9999] bg-background/98 text-foreground will-change-transform"
    >
      {/* Subtle architectural side-rails matching the homepage layout */}
      <div className="relative mx-auto flex h-full w-[calc(100%-1.5rem)] max-w-[1320px] flex-col border-x border-rail sm:w-[calc(100%-3rem)]">
        {/* Top editorial rail bar matching Navbar proportion */}
        <div className="flex h-14 items-center justify-between border-b border-rail px-4 sm:h-16 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-7 items-center justify-center text-foreground">
              <BrandLogo className="size-full" />
            </span>
            <span className="text-sm font-semibold tracking-[-0.02em] text-foreground">
              AI Doctor Assistance
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              playGlassTap()
              finish()
            }}
            className="press cursor-pointer rounded-full border border-border bg-surface/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-xs backdrop-blur-md transition-colors hover:bg-muted"
          >
            Skip
          </button>
        </div>

        {/* Center Architectural Stage */}
        <div className="relative flex flex-1 flex-col items-center justify-center overflow-hidden px-4 text-center sm:px-8">
          <ArchitecturalGrid cols={13} rows={7} className="opacity-65" />

          {/* Corner architectural rivets matching site cards */}
          <span className="rivet top-4 left-4 sm:top-6 sm:left-6" aria-hidden="true" />
          <span className="rivet top-4 right-4 sm:top-6 sm:right-6" aria-hidden="true" />
          <span className="rivet bottom-4 left-4 sm:bottom-6 sm:left-6" aria-hidden="true" />
          <span className="rivet bottom-4 right-4 sm:bottom-6 sm:right-6" aria-hidden="true" />

          <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-surface/85 px-3.5 py-1.5 text-xs font-medium text-muted-foreground shadow-xs backdrop-blur-md">
            <span className="size-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
            <span>{current.lang}</span>
          </div>

          <div className="flex min-h-[5.5rem] max-w-4xl items-center justify-center sm:min-h-[6.5rem]">
            <p
              key={current.text}
              className={
                isWelcome
                  ? "preloader-word-in font-serif text-[clamp(26px,4.4vw,56px)] leading-[1.08] tracking-[-0.02em] text-balance text-foreground"
                  : "preloader-word-in font-serif text-[clamp(36px,6vw,72px)] leading-[1.04] tracking-[-0.025em] text-foreground"
              }
            >
              {current.text}
            </p>
          </div>

          <p
            className={`mt-4 max-w-md text-xs text-muted-foreground transition-opacity duration-200 sm:text-sm ${
              isWelcome ? "opacity-100" : "opacity-0"
            }`}
          >
            Offline Clinical AI · Medicine OCR · Specialist Discovery
          </p>
        </div>

        {/* Bottom hairline progress rail */}
        <div className="relative border-t border-rail px-4 py-3.5 sm:px-6">
          <div className="flex items-center justify-between gap-4 text-[11px] font-medium text-muted-foreground">
            <span>Clinical Care Suite</span>
            <span className="tabular-nums">
              {index + 1} / {GREETINGS.length}
            </span>
          </div>
          <div className="mt-2 h-[2px] w-full overflow-hidden rounded-full bg-border/60">
            <div
              className="h-full origin-left bg-foreground transition-transform duration-150 ease-out"
              style={{ transform: `scaleX(${progressRatio})` }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

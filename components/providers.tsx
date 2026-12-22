"use client"

import React, { createContext, useCallback, useContext, useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { ThemeProvider as NextThemesProvider, useTheme } from "next-themes"
import { Phone, AlertTriangle, ShieldAlert } from "lucide-react"
import {
  GlassButton,
  setGlassTempo,
  type GlassTempo,
} from "@/components/liquid-glass"
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogIcon,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog"
import { GlassToaster } from "@/components/liquid-glass/glass-toast"
import { sweepFrom, sweepPage } from "@/components/liquid-glass/glass-sweep"
import { WordsPreloader } from "@/components/ui/words-preloader"
import {
  isSoundEnabled,
  playGlassTap,
  playSwitchClick,
  setSoundEnabled as persistSoundEnabled,
} from "@/lib/sound-effects"

// glimm's theme turn timings & palettes from https://liquidglass.onemorethink.dev/docs/sweep (snappier ~1.8s wave)
const THEME_TURN = {
  look: "band" as const,
  gather: 360,
  hold: 1,
  strike: 1,
  snap: 260,
  release: 180,
  run: 1400,
  tight: 28,
  curve: 0.12,
  alpha: 1.1,
  brightness: 1.15,
  dim: 1.15,
  swell: 0.15,
  tones: 0,
  soft: 1.2,
  dusk: 0.09,
}

const THEME_PALETTE = {
  dark: {
    a: [0.6845, 0.4668, 0.5485] as [number, number, number],
    b: [0.3523, 0.3275, 0.4449] as [number, number, number],
    c: [0.5, 0.5, 0.5] as [number, number, number],
    d: [0.8777, 0.2144, 0.525] as [number, number, number],
  },
  light: {
    a: [0.2145, 0.5587, 0.8347] as [number, number, number],
    b: [0.258, 0.2285, 0.173] as [number, number, number],
    c: [0.5, 0.5, 0.5] as [number, number, number],
    d: [0.3511, 0.9302, 0.6401] as [number, number, number],
  },
}

const INTRO_SESSION_KEY = "ai-doc-intro-v1"

type SiteContextValue = {
  tempo: GlassTempo
  setTempo: (next: GlassTempo) => void
  soundEnabled: boolean
  toggleSound: () => void
  openEmergency: () => void
  toggleThemeWithSweep: (buttonEl?: Element | null) => void
  replayIntro: () => void
  resolvedTheme: "light" | "dark"
}

const SiteContext = createContext<SiteContextValue>({
  tempo: "quick",
  setTempo: () => {},
  soundEnabled: true,
  toggleSound: () => {},
  openEmergency: () => {},
  toggleThemeWithSweep: () => {},
  replayIntro: () => {},
  resolvedTheme: "light",
})

export function useSiteControls() {
  return useContext(SiteContext)
}

function SiteStateBridge({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { resolvedTheme, setTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [tempo, setTempoState] = useState<GlassTempo>("quick")
  const [soundEnabled, setSoundState] = useState(true)
  const [emergencyOpen, setEmergencyOpen] = useState(false)
  const [introState, setIntroState] = useState<"pending" | "showing" | "done">("pending")

  const handleIntroComplete = useCallback(() => {
    document.documentElement.removeAttribute("data-intro")
    setIntroState("done")
  }, [])

  // Default Liquid Glass engine to snappy `quick` tempo + restore user audio preference
  useEffect(() => {
    setMounted(true)
    setGlassTempo("quick")
    setSoundState(isSoundEnabled())
  }, [])

  // Show fast regional greeting preloader once per session on initial `/` entry (or `?intro=1`)
  useEffect(() => {
    if (pathname !== "/") {
      document.documentElement.removeAttribute("data-intro")
      setIntroState("done")
      return
    }
    try {
      const params = new URLSearchParams(window.location.search)
      const forceIntro = params.get("intro") === "1"
      if (forceIntro || window.sessionStorage.getItem(INTRO_SESSION_KEY) !== "1") {
        window.sessionStorage.setItem(INTRO_SESSION_KEY, "1")
        document.documentElement.setAttribute("data-intro", "1")
        setIntroState("showing")
      } else {
        document.documentElement.removeAttribute("data-intro")
        setIntroState("done")
      }
    } catch {
      document.documentElement.removeAttribute("data-intro")
      setIntroState("done")
    }
  }, [pathname])

  // Global gentle acoustic feedback on UI clicks (skips inputs/non-interactive divs)
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (e.button > 0) return
      const target = e.target instanceof Element ? e.target : null
      if (!target) return
      const interactive = target.closest(
        'button, a[href], [role="tab"], [role="radio"], [role="switch"], [role="checkbox"], [role="menuitem"], [role="option"], [data-glass-host], summary',
      )
      if (!interactive) return
      if (
        interactive.matches('[role="switch"], [role="checkbox"]') ||
        interactive.getAttribute("aria-label")?.toLowerCase().includes("toggle")
      ) {
        playSwitchClick(interactive.getAttribute("aria-checked") !== "true")
      } else {
        playGlassTap()
      }
    }
    window.addEventListener("pointerdown", onPointerDown, { passive: true, capture: true })
    return () => window.removeEventListener("pointerdown", onPointerDown, { capture: true })
  }, [])

  // Only mark the home hero entrance as completed after `/` has actually started & played its reveal
  useEffect(() => {
    if (pathname !== "/" || introState !== "done") return
    try {
      if (sessionStorage.getItem("ai-doc-entered") === "1") {
        document.documentElement.setAttribute("data-entered", "1")
        return
      }
    } catch {}
    document.documentElement.removeAttribute("data-entered")
    const timer = window.setTimeout(() => {
      document.documentElement.setAttribute("data-entered", "1")
      try {
        sessionStorage.setItem("ai-doc-entered", "1")
      } catch {}
    }, 1150)
    return () => window.clearTimeout(timer)
  }, [pathname, introState])

  // Keep `data-theme` and `colorScheme` synchronized with `next-themes` class without overriding dark SSR script early
  useEffect(() => {
    if (!mounted) return
    const mode =
      resolvedTheme === "dark" || resolvedTheme === "light"
        ? resolvedTheme
        : document.documentElement.classList.contains("dark")
          ? "dark"
          : "light"
    document.documentElement.setAttribute("data-theme", mode)
    document.documentElement.style.colorScheme = mode
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
      m.setAttribute("content", mode === "dark" ? "#08090a" : "#fbfbfc")
    }
  }, [resolvedTheme, mounted])

  const setTempo = useCallback((next: GlassTempo) => {
    setTempoState(next)
    setGlassTempo(next)
  }, [])

  const toggleSound = useCallback(() => {
    setSoundState((prev) => {
      const next = !prev
      persistSoundEnabled(next)
      if (next) playSwitchClick(true)
      return next
    })
  }, [])

  const replayIntro = useCallback(() => {
    try {
      window.sessionStorage.removeItem("ai-doc-entered")
    } catch {}
    document.documentElement.removeAttribute("data-entered")
    document.documentElement.setAttribute("data-intro", "1")
    setIntroState("showing")
  }, [])

  const currentTheme: "light" | "dark" =
    mounted &&
    (resolvedTheme === "dark" ||
      (resolvedTheme !== "light" &&
        typeof document !== "undefined" &&
        document.documentElement.classList.contains("dark")))
      ? "dark"
      : "light"

  const toggleThemeWithSweep = useCallback(
    (buttonEl?: Element | null) => {
      const isDarkNow =
        typeof document !== "undefined"
          ? document.documentElement.classList.contains("dark")
          : currentTheme === "dark"
      const next: "light" | "dark" = isDarkNow ? "light" : "dark"
      const apply = () => {
        document.documentElement.classList.toggle("dark", next === "dark")
        document.documentElement.setAttribute("data-theme", next)
        document.documentElement.style.colorScheme = next
        for (const m of document.querySelectorAll('meta[name="theme-color"]')) {
          m.setAttribute("content", next === "dark" ? "#08090a" : "#fbfbfc")
        }
        try {
          localStorage.setItem("theme", next)
        } catch {}
        setTheme(next)
        if (typeof ResizeObserver !== "undefined") {
          const swap = new ResizeObserver(() => {
            swap.disconnect()
            for (const a of document.getAnimations()) {
              if (typeof CSSTransition !== "undefined" && a instanceof CSSTransition) {
                a.finish()
              }
            }
          })
          swap.observe(document.documentElement)
        }
      }

      if (buttonEl) {
        try {
          const started = sweepPage({
            ...sweepFrom(buttonEl, "center"),
            colors: null,
            tune: { ...THEME_TURN, palette: THEME_PALETTE[next] },
            work: Promise.resolve(),
            change: apply,
          })
          if (started) return
        } catch {
          // fallback to instant toggle
        }
      }
      apply()
    },
    [currentTheme, setTheme],
  )

  return (
    <SiteContext.Provider
      value={{
        tempo,
        setTempo,
        soundEnabled,
        toggleSound,
        openEmergency: () => setEmergencyOpen(true),
        toggleThemeWithSweep,
        replayIntro,
        resolvedTheme: currentTheme,
      }}
    >
      {introState === "showing" && pathname === "/" && <WordsPreloader onComplete={handleIntroComplete} />}

      {children}

      <GlassToaster side="top" align="end" title="Care Alerts" />

      <GlassDialog open={emergencyOpen} onOpenChange={setEmergencyOpen}>
        <GlassDialogContent>
          <GlassDialogIcon>
            <ShieldAlert className="size-7 text-rose-500" />
          </GlassDialogIcon>
          <GlassDialogTitle>Emergency Medical Services (India)</GlassDialogTitle>
          <GlassDialogDescription>
            If you or someone nearby has chest pain, severe breathing trouble, sudden weakness, heavy bleeding, or loss of consciousness, call emergency services immediately.
          </GlassDialogDescription>

          <div className="flex flex-col gap-2.5 text-sm">
            <div className="flex items-center justify-between rounded-2xl bg-black/[0.04] px-4 py-3 dark:bg-white/[0.06]">
              <div>
                <p className="font-semibold">Ambulance</p>
                <p className="text-xs opacity-60">24/7 Medical Transport</p>
              </div>
              <GlassButton asChild pull={false} size="sm" material="tinted" className="bg-rose-600 text-white" icon={<Phone />}>
                <a href="tel:102">Call 102</a>
              </GlassButton>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-black/[0.04] px-4 py-3 dark:bg-white/[0.06]">
              <div>
                <p className="font-semibold">National Emergency</p>
                <p className="text-xs opacity-60">All-in-one Emergency Response</p>
              </div>
              <GlassButton asChild pull={false} size="sm" material="tinted" className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" icon={<AlertTriangle />}>
                <a href="tel:108">Call 108</a>
              </GlassButton>
            </div>
            <div className="flex items-center justify-between rounded-2xl bg-black/[0.04] px-4 py-3 dark:bg-white/[0.06]">
              <div>
                <p className="font-semibold">Mental Health Helpline (Kiran)</p>
                <p className="text-xs opacity-60">Free 24/7 Toll-Free Support</p>
              </div>
              <GlassButton
                asChild
                pull={false}
                size="sm"
                material="tinted"
                className="bg-neutral-200 text-neutral-900 hover:bg-neutral-300 dark:bg-neutral-800 dark:text-white dark:hover:bg-neutral-700"
              >
                <a href="tel:18005990019">1800-599-0019</a>
              </GlassButton>
            </div>
          </div>

          <GlassDialogFooter>
            <GlassDialogClose>Close</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>
    </SiteContext.Provider>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <NextThemesProvider attribute="class" defaultTheme="light" enableSystem={false} disableTransitionOnChange>
      <SiteStateBridge>{children}</SiteStateBridge>
    </NextThemesProvider>
  )
}

"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import {
  Menu,
  X,
  Sun,
  Moon,
  SlidersHorizontal,
  Phone,
  Bell,
  Volume2,
  VolumeX,
  Sparkles,
} from "lucide-react"
import { BrandLogo } from "@/components/brand-logo"
import {
  GlassBadge,
  GlassButton,
  GlassTabs,
} from "@/components/liquid-glass"
import {
  GlassPopover,
  GlassPopoverClose,
  GlassPopoverContent,
  GlassPopoverDescription,
  GlassPopoverTitle,
  GlassPopoverTrigger,
} from "@/components/liquid-glass/glass-popover"
import { toast } from "@/components/liquid-glass/glass-toast"
import { useSiteControls } from "@/components/providers"

const navItems = [
  { name: "Home", href: "/" },
  { name: "Symptoms", href: "/symptoms" },
  { name: "Medicines", href: "/medicines" },
  { name: "Doctors", href: "/doctors" },
  { name: "Health Risk", href: "/health-risk" },
]

function ProgressiveBlurEdge({ side }: { side: "left" | "right" }) {
  const dir = side === "left" ? "270deg" : "90deg"
  const stops = [
    { start: 0, p1: 16.6667, p2: 33.3333, p3: 50, blur: "0.5px" },
    { start: 16.6667, p1: 33.3333, p2: 50, p3: 66.6667, blur: "1px" },
    { start: 33.3333, p1: 50, p2: 66.6667, p3: 83.3333, blur: "2px" },
    { start: 50, p1: 66.6667, p2: 83.3333, p3: 100, blur: "4px" },
    { start: 66.6667, p1: 83.3333, p2: 100, p3: 116.6667, blur: "8px" },
  ]
  return (
    <span
      aria-hidden="true"
      className={`band-blur pointer-events-none absolute inset-y-0 w-[var(--edge)] ${side === "left" ? "left-0" : "right-0"}`}
    >
      {stops.map((s, i) => {
        const mask = `linear-gradient(${dir}, rgb(0 0 0 / 0) ${s.start}%, rgb(0 0 0 / 1) ${s.p1}%, rgb(0 0 0 / 1) ${s.p2}%, rgb(0 0 0 / 0) ${s.p3}%)`
        return (
          <span
            key={i}
            className="absolute inset-0"
            style={{
              maskImage: mask,
              WebkitMaskImage: mask,
              backdropFilter: `blur(${s.blur})`,
              WebkitBackdropFilter: `blur(${s.blur})`,
            }}
          />
        )
      })}
    </span>
  )
}

export function Navbar() {
  const pathname = usePathname()
  const router = useRouter()
  const {
    tempo,
    setTempo,
    soundEnabled,
    toggleSound,
    openEmergency,
    toggleThemeWithSweep,
    replayIntro,
    resolvedTheme,
  } = useSiteControls()
  const [hoveredIdx, setHoveredIdx] = React.useState<number | null>(null)
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const [scrolled, setScrolled] = React.useState(false)
  const listRef = React.useRef<HTMLUListElement>(null)
  const itemRefs = React.useRef<(HTMLAnchorElement | null)[]>([])
  const shownRef = React.useRef(false)
  const [pill, setPill] = React.useState<{
    left: number
    width: number
    opacity: number
    instant: boolean
  }>({
    left: 0,
    width: 0,
    opacity: 0,
    instant: true,
  })

  const activeIdx = React.useMemo(() => {
    const idx = navItems.findIndex((item) =>
      item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/"),
    )
    return idx >= 0 ? idx : 0
  }, [pathname])

  const targetIdx = hoveredIdx !== null ? hoveredIdx : activeIdx

  const updatePill = React.useCallback(() => {
    const list = listRef.current
    const el = itemRefs.current[targetIdx]
    if (!list || !el) return
    const listRect = list.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    if (elRect.width <= 0) return
    const isFirst = !shownRef.current
    shownRef.current = true
    setPill({
      left: elRect.left - listRect.left,
      width: elRect.width,
      opacity: 1,
      instant: isFirst,
    })
  }, [targetIdx])

  React.useEffect(() => {
    updatePill()
    window.addEventListener("resize", updatePill)
    let cancelled = false
    document.fonts?.ready.then(() => {
      if (!cancelled) updatePill()
    })
    return () => {
      cancelled = true
      window.removeEventListener("resize", updatePill)
    }
  }, [updatePill])

  React.useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  React.useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  React.useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false)
    }
    const mq = window.matchMedia("(min-width: 1024px)")
    const onMqChange = (e: MediaQueryListEvent) => {
      if (e.matches) setMobileOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    mq.addEventListener("change", onMqChange)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      mq.removeEventListener("change", onMqChange)
    }
  }, [mobileOpen])

  const showBarBackdrop = pathname !== "/" || scrolled

  return (
    <>
      {/* Top Scrolling Advisory Band */}
      <div className="relative z-[41] border-b border-rail">
        <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail sm:w-[calc(100%-3rem)]">
          <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", bottom: "-0.5px", translate: "-50% 50%" }} />
          <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", bottom: "-0.5px", translate: "50% 50%" }} />
          <button
            type="button"
            onClick={openEmergency}
            data-sweep-above=""
            className="band relative flex h-[var(--band)] w-full cursor-pointer items-center overflow-hidden text-xs font-medium whitespace-nowrap text-foreground outline-offset-[-2px] [--edge:2.5rem] sm:[--edge:5rem]"
          >
            <span className="sr-only">Emergency Contacts: 102 Ambulance and 108 Emergency Services</span>
            <span aria-hidden="true" className="band-window flex w-full overflow-hidden">
              <span className="band-track flex w-max min-w-[200%] shrink-0">
                {[0, 1].map((half) => (
                  <span key={half} className="flex flex-[1_0_auto] items-center justify-around">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span key={i} className="flex shrink-0 items-center">
                        <span className="px-4">
                          {i % 2 === 0
                            ? "Emergency: 102 Ambulance • 108 Emergency"
                            : "24/7 AI Health Guidance • Tap for Quick Helplines"}
                        </span>
                        <i className="size-1 shrink-0 rounded-full bg-faint" />
                      </span>
                    ))}
                  </span>
                ))}
              </span>
            </span>
            <span aria-hidden="true" className="band-still w-full items-center justify-center">
              Emergency: 102 Ambulance • 108 Emergency Services
            </span>
            <ProgressiveBlurEdge side="left" />
            <ProgressiveBlurEdge side="right" />
          </button>
        </div>
      </div>

      {/* Sticky Rail-Framed Header */}
      <header className="sticky top-0 z-40 w-full border-b border-rail">
        <div
          aria-hidden="true"
          className={`absolute inset-0 -z-10 transition-[background-color,backdrop-filter] duration-200 ${
            showBarBackdrop
              ? "bg-background/80 backdrop-blur-xl backdrop-saturate-150"
              : "bg-transparent"
          }`}
        />
        <div className="relative mx-auto flex h-14 w-[calc(100%-1.5rem)] max-w-[1320px] items-center gap-2 border-x border-rail px-3 sm:h-16 sm:w-[calc(100%-3rem)] sm:gap-4 sm:px-6">
          <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", bottom: "-0.5px", translate: "-50% 50%" }} />
          <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", bottom: "-0.5px", translate: "50% 50%" }} />

          <div className="flex min-w-0 shrink items-center gap-2 sm:gap-2.5">
            <Link href="/" className="press flex min-w-0 items-center gap-2 text-foreground sm:gap-2.5">
              <span className="flex size-7 shrink-0 items-center justify-center rounded-full border border-teal-600/25 bg-teal-500/10 p-1 text-[#0d9488] sm:size-8 sm:p-1.5 dark:border-teal-400/30 dark:bg-teal-400/10 dark:text-[#2dd4bf]">
                <BrandLogo className="size-full" />
              </span>
              <span className="truncate font-serif text-sm tracking-tight sm:text-lg">AI Doctor Assistance</span>
            </Link>
            <GlassBadge className="hidden shrink-0 bg-emerald-600 text-white sm:inline-flex" dotColor="#a7f3d0">
              Live
            </GlassBadge>
          </div>

          {/* Center Sliding Pill Navigation */}
          <nav
            aria-label="Primary"
            className="absolute left-1/2 hidden w-max -translate-x-1/2 lg:block"
            onMouseLeave={() => setHoveredIdx(null)}
          >
            <ul
              ref={listRef}
              className="relative flex list-none items-center rounded-full border border-border bg-surface/75 p-1 shadow-[0_1px_2px_rgba(0,0,0,0.04)] backdrop-blur-md"
            >
              <li
                aria-hidden="true"
                role="presentation"
                className="pointer-events-none absolute inset-y-1 left-0 rounded-full bg-muted shadow-[inset_0_0_0_1px_hsl(var(--border))] transition-[translate,width,opacity] duration-[180ms,180ms,120ms] ease-[var(--ease-drawer)] motion-reduce:transition-opacity"
                style={{
                  translate: `${pill.left}px 0`,
                  width: `${pill.width}px`,
                  opacity: pill.opacity,
                  transitionDuration: pill.instant ? "0ms" : undefined,
                }}
              />
              {navItems.map((item, i) => {
                const isActive = i === activeIdx
                return (
                  <li key={item.href}>
                    <Link
                      ref={(el) => {
                        itemRefs.current[i] = el
                      }}
                      href={item.href}
                      onMouseEnter={() => setHoveredIdx(i)}
                      aria-current={isActive ? "page" : undefined}
                      className={`press relative z-10 flex h-8 cursor-pointer items-center rounded-full px-3.5 text-sm font-medium whitespace-nowrap transition-colors ${
                        i === targetIdx
                          ? "text-foreground"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {item.name}
                    </Link>
                  </li>
                )
              })}
            </ul>
          </nav>

          {/* Right Action Controls */}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            {/* Motion, Sound & Quick Care Popover */}
            <div className="hidden sm:inline-flex">
              <GlassPopover>
                <GlassPopoverTrigger
                  aria-label="Motion & Care Settings"
                  className="h-8 w-8 !px-0"
                >
                  <SlidersHorizontal />
                </GlassPopoverTrigger>
                <GlassPopoverContent align="end" over="edge" className="w-80 dark:text-white">
                  <GlassPopoverTitle>Interface & Care Controls</GlassPopoverTitle>
                  <GlassPopoverDescription>
                    Adjust glass motion tempo, UI sound feedback, or replay the welcome animation.
                  </GlassPopoverDescription>
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">Glass Tempo</span>
                      <GlassTabs
                        aria-label="Glass Tempo"
                        size="sm"
                        value={tempo}
                        onValueChange={(next) => {
                          setTempo(next)
                          toast.info(`Glass tempo set to ${next}`, {
                            description:
                              next === "quick"
                                ? "Snappier 250ms transitions active."
                                : "Smooth physics spring tempo active.",
                          })
                        }}
                        options={[
                          { value: "quick", label: "Quick" },
                          { value: "default", label: "Smooth" },
                        ]}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-muted-foreground">Click Sound FX</span>
                      <GlassButton size="sm" onClick={toggleSound} icon={soundEnabled ? <Volume2 /> : <VolumeX />} iconPosition="start">
                        {soundEnabled ? "Sound On" : "Muted"}
                      </GlassButton>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <GlassPopoverClose
                        className="flex-1"
                        onClick={() =>
                          toast.success("Hydration reminder set", {
                            description: "Stay hydrated — check symptoms anytime.",
                            action: {
                              label: "View",
                              onAction: () => router.push("/symptoms"),
                            },
                          })
                        }
                      >
                        <Bell />
                        Test Alert
                      </GlassPopoverClose>
                      {pathname === "/" ? (
                        <GlassPopoverClose
                          variant="quiet"
                          className="flex-1"
                          onClick={replayIntro}
                        >
                          <Sparkles />
                          Replay Intro
                        </GlassPopoverClose>
                      ) : (
                        <GlassPopoverClose
                          variant="quiet"
                          className="flex-1 bg-rose-700 text-white hover:bg-rose-800"
                          onClick={openEmergency}
                        >
                          <Phone />
                          102 / 108
                        </GlassPopoverClose>
                      )}
                    </div>
                  </div>
                </GlassPopoverContent>
              </GlassPopover>
            </div>

            {/* Sound Effects Switch */}
            <button
              type="button"
              aria-label="Toggle sound effects"
              aria-pressed={soundEnabled}
              onClick={toggleSound}
              title={soundEnabled ? "Mute button sound effects" : "Enable button sound effects"}
              className="press inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/75 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <span aria-hidden="true" className="icon-swap">
                <Volume2 className="size-4" data-shown={soundEnabled ? "true" : "false"} />
                <VolumeX className="size-4" data-shown={soundEnabled ? "false" : "true"} />
              </span>
            </button>

            {/* Theme Switch with sweepPage Wave Transition */}
            <button
              type="button"
              aria-label="Toggle theme"
              onClick={(e) => toggleThemeWithSweep(e.currentTarget)}
              className="press inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/75 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              <span aria-hidden="true" className="icon-swap">
                <Sun className="size-4" data-shown={resolvedTheme === "dark" ? "true" : "false"} />
                <Moon className="size-4" data-shown={resolvedTheme === "light" ? "true" : "false"} />
              </span>
            </button>

            {/* Emergency Quick Button on Desktop */}
            <div className="hidden sm:inline-flex">
              <GlassButton
                size="sm"
                material="tinted"
                pull={false}
                onClick={openEmergency}
                className="bg-rose-600 text-white"
                icon={<Phone />}
                iconPosition="start"
              >
                102 / 108
              </GlassButton>
            </div>

            {/* Mobile Menu Toggle */}
            <button
              type="button"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="press inline-flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-border bg-surface/75 text-foreground hover:bg-muted lg:hidden"
            >
              <span aria-hidden="true" className="icon-swap">
                <Menu className="size-4" data-shown={mobileOpen ? "false" : "true"} />
                <X className="size-4" data-shown={mobileOpen ? "true" : "false"} />
              </span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Sheet */}
        {mobileOpen && (
          <div
            role="dialog"
            aria-label="Mobile Navigation"
            className="sheet-drop-in border-t border-rail bg-background/95 backdrop-blur-xl lg:hidden"
          >
            <div className="mx-auto flex w-[calc(100%-1.5rem)] max-w-[1320px] flex-col gap-2 border-x border-rail px-3 py-4 sm:w-[calc(100%-3rem)] sm:px-4">
              {navItems.map((item) => {
                const isActive =
                  item.href === "/" ? pathname === "/" : pathname === item.href || pathname.startsWith(item.href + "/")
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`press flex items-center justify-between rounded-2xl px-4 py-3 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-foreground text-background"
                        : "bg-muted/60 text-foreground hover:bg-muted"
                    }`}
                  >
                    <span>{item.name}</span>
                    <span className="text-xs opacity-60">Open</span>
                  </Link>
                )
              })}
              <div className="mt-2 flex flex-wrap items-center gap-2 border-t border-border pt-2">
                <GlassButton
                  size="sm"
                  pull={false}
                  material="tinted"
                  className="flex-1 bg-rose-600 text-white"
                  onClick={() => {
                    setMobileOpen(false)
                    openEmergency()
                  }}
                  icon={<Phone />}
                  iconPosition="start"
                >
                  Emergency 102 / 108
                </GlassButton>
              </div>
            </div>
          </div>
        )}
      </header>
    </>
  )
}

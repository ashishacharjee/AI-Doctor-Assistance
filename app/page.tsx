"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import {
  Stethoscope,
  Brain,
  Pill,
  Search,
  ArrowRight,
  HeartPulse,
  Sparkles,
  Camera,
  UserCheck,
} from "lucide-react"
import {
  GlassButton,
  GlassCard,
  GlassSlideToConfirm,
  GlassTabs,
} from "@/components/liquid-glass"
import {
  GlassAccordion,
  GlassAccordionClose,
  GlassAccordionContent,
  GlassAccordionItem,
  GlassAccordionList,
  GlassAccordionNext,
  GlassAccordionPrevious,
  GlassAccordionTrigger,
} from "@/components/liquid-glass/glass-accordion"
import { GlassSearch, type GlassSearchLayer } from "@/components/liquid-glass/glass-search"
import { pullPage, sweepFrom, sweepPage } from "@/components/liquid-glass/glass-sweep"
import { toast } from "@/components/liquid-glass/glass-toast"
import { Navbar } from "@/components/navbar"
import { SiteFooter } from "@/components/site-footer"
import { ArchitecturalGrid } from "@/components/architectural-grid"
import { StaggeredGrid } from "@/components/ui/staggered-grid"
import { useSiteControls } from "@/components/providers"
import { searchMedicines } from "@/lib/medicine-database"
import { queryMedicinesFromSupabase } from "@/lib/supabase/database"
import { playSuccessChime } from "@/lib/sound-effects"

const CARE_COLORS = ["#0a84ff", "#10b981", "#fb7185", "#f59e0b", "#8b5cf6", "#06b6d4"]

const FADE_MASK = `url("data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 1" preserveAspectRatio="none"><linearGradient id="f"><stop offset="0" stop-opacity="0"/><stop offset=".12"/><stop offset=".88"/><stop offset="1" stop-opacity="0"/></linearGradient><rect width="100" height="1" fill="url(#f)"/></svg>',
)}")`

function MovingColourRow({ shift, seconds, reverse = false }: { shift: number; seconds: number; reverse?: boolean }) {
  const pills = [...CARE_COLORS, ...CARE_COLORS].map((_, i) => CARE_COLORS[(i + shift) % CARE_COLORS.length])
  return (
    <div
      data-glass-marquee=""
      className="flex w-max"
      style={
        {
          "--glass-marquee-duration": `${seconds}s`,
          animationDirection: reverse ? "reverse" : undefined,
        } as React.CSSProperties
      }
    >
      {[0, 1].map((half) => (
        <div key={half} className="flex gap-3 pr-3">
          {pills.map((colour, i) => (
            <span key={i} className="h-11 w-24 shrink-0 rounded-full opacity-90" style={{ background: colour }} />
          ))}
        </div>
      ))}
    </div>
  )
}

const COMMON_SYMPTOMS = [
  { value: "Fever", label: "Fever", description: "General • Viral / Bacterial evaluation" },
  { value: "Headache", label: "Headache", description: "Neurological • Tension / Migraine" },
  { value: "Cough", label: "Cough", description: "Respiratory • Dry or productive cough" },
  { value: "Sore Throat", label: "Sore Throat", description: "Respiratory • Throat discomfort" },
  { value: "Stomach Pain", label: "Stomach Pain", description: "Digestive • Gastritis / Acidity" },
  { value: "Chest Pain", label: "Chest Pain", description: "Urgent • Immediate cardiac screening" },
  { value: "Shortness of Breath", label: "Shortness of Breath", description: "Urgent • Respiratory evaluation" },
  { value: "Dizziness", label: "Dizziness", description: "Neurological • Hydration / Vertigo" },
  { value: "Rash", label: "Skin Rash", description: "Dermatology • Allergy / Irritation" },
]

const SPECIALTIES = [
  { value: "Cardiology", label: "Cardiology", description: "Heart & cardiovascular specialists" },
  { value: "Neurology", label: "Neurology", description: "Brain & nervous system care" },
  { value: "General Medicine", label: "General Medicine", description: "Primary care physicians" },
  { value: "Dermatology", label: "Dermatology", description: "Skin, hair & allergy care" },
  { value: "Pediatrics", label: "Pediatrics", description: "Infant & child specialists" },
  { value: "Orthopedics", label: "Orthopedics", description: "Bone, joint & spine care" },
  { value: "Ophthalmology", label: "Ophthalmology", description: "Vision & eye care" },
  { value: "Endocrinology", label: "Endocrinology", description: "Diabetes & hormone specialists" },
]

const CARE_MODULES = {
  symptoms: {
    title: "AI Symptom Triage",
    summary: "Describe symptoms by text or voice and get condition probabilities, OTC options & emergency detection.",
    href: "/symptoms",
    cta: "Start Symptom Check",
    metric: "3-Step Triage",
  },
  medicines: {
    title: "Medicine OCR & Lookup",
    summary: "Search 300+ Indian medicines, compare pharmacy links, or scan packaging live with your camera.",
    href: "/medicines",
    cta: "Explore Medicines",
    metric: "300+ Meds",
  },
  doctors: {
    title: "Specialist Finder & Booking",
    summary: "Filter verified specialists across 11+ fields and schedule appointments with the interactive date reel.",
    href: "/doctors",
    cta: "Find a Doctor",
    metric: "15+ Doctors",
  },
  risk: {
    title: "Health Risk Scoring",
    summary: "Adjust vitals with tactile liquid-glass sliders and switches to compute personalized risk & drug interactions.",
    href: "/health-risk",
    cta: "Calculate Risk",
    metric: "Live Scoring",
  },
} as const

type ModuleKey = keyof typeof CARE_MODULES

const JOURNEY_STEPS = [
  {
    value: "describe",
    title: "01. Describe Symptoms",
    text: "Type how you feel, pick from categorized symptom chips, or speak naturally in English, Hindi, or Bengali.",
    href: "/symptoms",
    cta: "Open Symptom Checker",
  },
  {
    value: "scan",
    title: "02. Scan & Verify Medicines",
    text: "Point your camera or upload a photo of a medicine strip for live Tesseract OCR matching and pharmacy price links.",
    href: "/medicines",
    cta: "Open Medicine Scanner",
  },
  {
    value: "book",
    title: "03. Connect with Specialists",
    text: "Browse specialists by city or condition and book a consultation slot directly using the 3D glass date reel.",
    href: "/doctors",
    cta: "Browse Doctors",
  },
  {
    value: "score",
    title: "04. Track Health Risk",
    text: "Simulate blood pressure, cholesterol, BMI, and medication interactions in real time.",
    href: "/health-risk",
    cta: "Open Risk Calculator",
  },
]

const FAQ_TILES = [
  {
    value: "accuracy",
    question: "How does AI Symptom Analysis work?",
    answer:
      "Our built-in Clinical Intelligence Engine screens emergency red flags (102/108), scores multi-symptom combinations locally with zero API dependency, and matches Indian medications safely by age and duration.",
  },
  {
    value: "ocr",
    question: "How do I scan a medicine strip?",
    answer:
      "Open Medicines → Camera Scan or Upload Image. Tesseract.js OCR and BarcodeDetector extract packaging details locally and look up your catalog.",
  },
  {
    value: "booking",
    question: "Can I book a doctor appointment here?",
    answer:
      "Yes. On the Doctors page, tap Book on any doctor card to open the appointment dialog with the 3D Glass Date Reel and Slide-to-Confirm flow persisted to Supabase.",
  },
  {
    value: "privacy",
    question: "How is my session data managed?",
    answer:
      "Your symptom assessments, consultation messages, risk scores, and bookings isolate per browser session through PostgreSQL Row-Level Security on Supabase.",
  },
]

export default function HomePage() {
  const router = useRouter()
  const { openEmergency } = useSiteControls()
  const slideWrapRef = useRef<HTMLDivElement>(null)
  const [activeModule, setActiveModule] = useState<ModuleKey>("symptoms")

  useEffect(() => {
    router.prefetch("/symptoms")
    router.prefetch("/medicines")
    router.prefetch("/doctors")
    router.prefetch("/health-risk")
    const slider = slideWrapRef.current?.querySelector('[role="slider"]')
    if (slider) return pullPage(slider)
  }, [router])

  const navigateAndWait = async (href: string) => {
    const targetPath = href.split("?")[0].replace(/\/+$/, "") || "/"
    router.push(href)
    await new Promise<void>((resolve) => {
      const start = performance.now()
      const check = () => {
        const current = window.location.pathname.replace(/\/+$/, "") || "/"
        if (current === targetPath || performance.now() - start > 180) {
          requestAnimationFrame(() => resolve())
          return
        }
        requestAnimationFrame(check)
      }
      requestAnimationFrame(check)
    })
  }

  const handleSlideToExplore = async () => {
    playSuccessChime()
    const slider = slideWrapRef.current?.querySelector('[role="slider"]')
    const work = new Promise((resolve) => setTimeout(resolve, 140))
    const change = () => navigateAndWait("/symptoms")

    if (slider) {
      const started = sweepPage({
        ...sweepFrom(slider, "center"),
        under: null,
        colors: null,
        tune: { edge: 30, tones: 0.15, linger: 0.25, sink: 1, gather: 120, snap: 120, beat: 120, run: 780 },
        work,
        change,
      })
      if (started) {
        await work
        return
      }
    }
    await work
    await change()
  }

  const searchLayers: GlassSearchLayer[] = [
    {
      value: "medicines",
      label: "Medicines",
      icon: <Pill className="size-4" />,
      search: async (query, signal) => {
        if (signal.aborted) return []
        const remote = await queryMedicinesFromSupabase(query)
        if (signal.aborted) return []
        const matches = (remote && remote.length > 0 ? remote : searchMedicines(query)).slice(0, 8)
        return matches.map((m) => ({
          value: m.name,
          label: `${m.name} (${m.brand})`,
          description: `${m.genericName} • ₹${m.price}`,
          keywords: [m.genericName, m.brand, ...m.uses],
        }))
      },
    },
    {
      value: "symptoms",
      label: "Symptoms",
      icon: <Brain className="size-4" />,
      items: COMMON_SYMPTOMS,
    },
    {
      value: "doctors",
      label: "Doctors",
      icon: <Stethoscope className="size-4" />,
      items: SPECIALTIES,
    },
  ]

  const mod = CARE_MODULES[activeModule]

  return (
    <div className="min-h-screen bg-transparent text-foreground selection:bg-[#fbe1d1] selection:text-[#17191c]">
      <Navbar />

      <main className="overflow-x-clip">
        {/* 1. Viewport-Fitted Hero Section (fits cleanly on 320px mobile through 1440px+ desktop) */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail sm:w-[calc(100%-3rem)]">
            <div className="relative flex min-h-[calc(100dvh-var(--band,0px)-3.75rem)] flex-col items-center justify-center px-3.5 py-4 text-center sm:min-h-[min(600px,calc(100dvh-var(--band,0px)-4rem))] sm:px-6 sm:py-6">
              <ArchitecturalGrid cols={13} rows={7} className="opacity-70" />

              <div className="enter mb-3 flex flex-wrap items-center justify-center gap-2 sm:mb-4 sm:gap-3" style={{ "--d": "0.02s" } as React.CSSProperties}>
                <button
                  type="button"
                  onClick={openEmergency}
                  className="press inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface/85 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-md"
                >
                  <span className="relative flex size-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
                    <span className="relative inline-flex size-2 rounded-full bg-rose-500" />
                  </span>
                  Emergency: 102 / 108
                </button>
                <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-sky-600 px-2.5 text-xs font-semibold text-white">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-sky-200" />
                  24/7
                </span>
              </div>

              <h1
                className="enter font-serif text-[clamp(28px,4.8vw,64px)] leading-[1.06] tracking-[-0.02em] text-balance text-foreground"
                style={{ "--d": "0.08s" } as React.CSSProperties}
              >
                Your Health, Intelligently Guided.
              </h1>

              <p
                className="enter mt-2.5 max-w-[48ch] text-sm leading-relaxed text-balance text-muted-foreground sm:mt-3.5 sm:text-base md:text-lg"
                style={{ "--d": "0.14s", "--rise": "12px" } as React.CSSProperties}
              >
                Describe symptoms with offline clinical AI, scan medicine labels with live OCR, discover specialists, and score health risks.
              </p>

              {/* Hero Slide to Confirm */}
              <div
                className="enter mt-4 flex w-full justify-center sm:mt-5"
                style={{ "--d": "0.20s", "--rise": "12px" } as React.CSSProperties}
              >
                <div
                  ref={slideWrapRef}
                  data-sweep-keep=""
                  className="-mx-4 box-content w-full max-w-[min(22rem,calc(100vw-3rem))] rounded-[48px] px-4 py-1.5 sm:-mx-12 sm:px-12 sm:py-2"
                >
                  <GlassSlideToConfirm
                    size="xl"
                    fillClassName="bg-[#0284c7] text-white"
                    pendingLabel="Opening triage"
                    successLabel="Ready"
                    onConfirm={handleSlideToExplore}
                  >
                    Slide to start checkup
                  </GlassSlideToConfirm>
                </div>
              </div>

              {/* Action Buttons — pull={false} keeps <Link> clicks 100% crisp and reliable on all screens */}
              <div
                className="enter mt-3.5 flex w-full max-w-2xl flex-wrap items-center justify-center gap-2 sm:mt-4 sm:gap-2.5"
                style={{ "--d": "0.26s", "--rise": "10px" } as React.CSSProperties}
              >
                <GlassButton
                  asChild
                  pull={false}
                  material="tinted"
                  size="md"
                  className="bg-neutral-900 text-white sm:h-11 sm:px-5 sm:text-[15px] dark:bg-white dark:text-neutral-900"
                  icon={<ArrowRight />}
                >
                  <Link href="/symptoms">Talk to AI Doctor</Link>
                </GlassButton>
                <GlassButton
                  asChild
                  pull={false}
                  size="md"
                  tint={0.35}
                  className="sm:h-11 sm:px-5 sm:text-[15px]"
                  icon={<Search />}
                  iconPosition="start"
                >
                  <Link href="/medicines">Search Medicines</Link>
                </GlassButton>
                <GlassButton
                  asChild
                  pull={false}
                  size="md"
                  tint={0.35}
                  className="sm:h-11 sm:px-5 sm:text-[15px]"
                  icon={<UserCheck />}
                  iconPosition="start"
                >
                  <Link href="/doctors">Find Doctors</Link>
                </GlassButton>
                <GlassButton
                  asChild
                  pull={false}
                  size="md"
                  tint={0.35}
                  className="sm:h-11 sm:px-5 sm:text-[15px]"
                  icon={<HeartPulse />}
                  iconPosition="start"
                >
                  <Link href="/health-risk">Health Risk</Link>
                </GlassButton>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Unified Multi-Layer GlassSearch */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-4 py-14 sm:w-[calc(100%-3rem)] sm:px-6 sm:py-20">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Instant Unified Lookup</p>
              <h2 className="mt-2 font-serif text-2xl tracking-tight text-foreground sm:text-4xl">
                Search medicines, symptoms, or specialties
              </h2>
              <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
                Focus the field to watch its layers bud off as droplets, then pick any item to jump straight to that page.
              </p>
            </div>

            <div className="relative isolate mx-auto mt-8 flex min-h-[200px] w-full max-w-xl items-start justify-center pt-5">
              <ArchitecturalGrid cols={13} rows={5} />
              <GlassSearch
                label="Global healthcare search"
                placeholder="Search Paracetamol, Fever, Cardiology..."
                layers={searchLayers}
                layersAfter={750}
                limit={6}
                className="w-full max-w-md"
                onAction={(item, layer) => {
                  if (layer.value === "medicines") {
                    router.push(`/medicines?q=${encodeURIComponent(item.value)}`)
                  } else if (layer.value === "symptoms") {
                    router.push(`/symptoms?q=${encodeURIComponent(item.value)}`)
                  } else {
                    router.push(`/doctors?q=${encodeURIComponent(item.value)}`)
                  }
                }}
              />
            </div>
          </div>
        </section>

        {/* 3. Architectural Metrics (Fig 0.1 / 0.2 / 0.3) */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-4 py-14 sm:w-[calc(100%-3rem)] sm:px-10 sm:py-20">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <h2 className="mx-auto max-w-[22ch] text-center font-serif text-2xl leading-[1.08] tracking-tight text-balance text-foreground sm:text-[42px]">
              Comprehensive care, built for speed
            </h2>

            <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-3 md:gap-8">
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs text-muted-foreground">Fig 0.1</p>
                <p className="mt-3 text-[44px] leading-none font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-[64px]">
                  320+
                </p>
                <p className="mt-3 text-lg font-medium text-foreground">Medicines & OCR</p>
                <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Search Indian brands, generics, side effects, and scan bottle labels directly with your camera.
                </p>
              </div>
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs text-muted-foreground">Fig 0.2</p>
                <p className="mt-3 text-[44px] leading-none font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-[64px]">
                  15+
                </p>
                <p className="mt-3 text-lg font-medium text-foreground">Medical Specialists</p>
                <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Discover specialists by city or symptom and book appointments using the 3D Glass Date Reel.
                </p>
              </div>
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs text-muted-foreground">Fig 0.3</p>
                <p className="mt-3 text-[44px] leading-none font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-[64px]">
                  24/7
                </p>
                <p className="mt-3 text-lg font-medium text-foreground">Offline AI Triage</p>
                <p className="mt-1.5 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Zero-API differential clinical reasoning, Dr. AI follow-ups, emergency 102/108 alerts, and risk scoring.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Interactive Care Modules + Moving Colour Row */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-4 py-14 sm:w-[calc(100%-3rem)] sm:px-10 sm:py-20">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <div className="mx-auto mb-10 max-w-xl text-center">
              <h2 className="font-serif text-2xl tracking-tight text-foreground sm:text-4xl">
                Interactive Care Modules
              </h2>
              <p className="mt-2.5 text-sm text-muted-foreground sm:text-base">
                Switch between modules with the travelling magnifying lens and launch any workflow immediately.
              </p>
            </div>

            <div className="wipe relative flex flex-col items-center justify-center gap-6 overflow-hidden rounded-[28px] px-3 py-10 sm:px-6 sm:py-12">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 flex flex-col justify-center gap-4 overflow-hidden"
                style={{
                  maskImage: FADE_MASK,
                  WebkitMaskImage: FADE_MASK,
                  maskSize: "100% 100%",
                  WebkitMaskSize: "100% 100%",
                }}
              >
                <MovingColourRow shift={0} seconds={38} />
                <MovingColourRow shift={3} seconds={46} reverse />
                <MovingColourRow shift={1} seconds={42} />
              </div>

              <div className="relative z-10 max-w-full overflow-x-auto pb-1">
                <div className="mx-auto w-max">
                  <GlassTabs
                    aria-label="Care module switcher"
                    size="lg"
                    value={activeModule}
                    onValueChange={setActiveModule}
                    options={[
                      { value: "symptoms", label: "Symptoms", icon: <Brain /> },
                      { value: "medicines", label: "Medicines", icon: <Pill /> },
                      { value: "doctors", label: "Doctors", icon: <Stethoscope /> },
                      { value: "risk", label: "Risk", icon: <HeartPulse /> },
                    ]}
                  />
                </div>
              </div>

              <div className="relative grid w-full max-w-3xl grid-cols-1 gap-5 md:grid-cols-[240px_minmax(0,1fr)]">
                <GlassCard live className="relative flex flex-col justify-between p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider opacity-60">Status</span>
                    <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 text-xs font-semibold text-white">
                      <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-200" />
                      Ready
                    </span>
                  </div>
                  <div className="my-4">
                    <p className="text-3xl font-semibold tracking-tight">{mod.metric}</p>
                    <p className="mt-1 text-xs opacity-70">Supabase + Offline Clinical AI</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium opacity-75">
                    <Camera className="size-3.5" />
                    <span>OCR & Voice Ready</span>
                  </div>
                </GlassCard>

                <GlassCard live className="flex flex-col justify-between gap-5 p-6">
                  <div>
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider opacity-60">
                      <Sparkles className="size-3.5" />
                      <span>Active Care Tool</span>
                    </div>
                    <h3 className="mt-2 font-serif text-2xl tracking-tight">{mod.title}</h3>
                    <p className="mt-2 text-sm leading-relaxed opacity-80">{mod.summary}</p>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <GlassButton
                      asChild
                      pull={false}
                      size="lg"
                      material="tinted"
                      className="bg-[#0a6cff] text-white"
                      icon={<ArrowRight />}
                    >
                      <Link href={mod.href}>{mod.cta}</Link>
                    </GlassButton>
                    <GlassButton
                      size="lg"
                      pull={false}
                      onClick={() =>
                        toast.info(mod.title, {
                          description: mod.summary,
                          action: { label: "Open", onAction: () => router.push(mod.href) },
                        })
                      }
                    >
                      Pin Reminder
                    </GlassButton>
                  </div>
                </GlassCard>
              </div>
            </div>
          </div>
        </section>

        {/* 5. GlassAccordion (Pills & Tiles) */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-4 py-14 sm:w-[calc(100%-3rem)] sm:px-10 sm:py-20">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <div className="grid gap-12 lg:grid-cols-2 lg:items-start">
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Care Workflow</p>
                <h2 className="mt-2 font-serif text-2xl tracking-tight text-foreground sm:text-3xl">How It Works</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tap any pill to expand it into a full guide card with direct workflow links.
                </p>
                <div className="relative isolate mt-6 flex min-h-[21rem] items-center justify-center rounded-3xl sm:min-h-[24rem]">
                  <ArchitecturalGrid cols={11} rows={9} />
                  <GlassAccordion defaultValue={["describe"]} className="flex w-full items-center justify-center gap-3 sm:gap-5">
                    <div className="flex flex-col gap-3">
                      <GlassAccordionPrevious aria-label="Previous step" />
                      <GlassAccordionNext aria-label="Next step" />
                    </div>
                    <GlassAccordionList aria-label="Care workflow steps">
                      {JOURNEY_STEPS.map((step) => (
                        <GlassAccordionItem key={step.value} value={step.value}>
                          <GlassAccordionTrigger>{step.title}</GlassAccordionTrigger>
                          <GlassAccordionContent>
                            <p className="text-sm leading-relaxed opacity-85">{step.text}</p>
                            <div className="mt-4">
                              <GlassButton
                                asChild
                                pull={false}
                                size="sm"
                                material="tinted"
                                className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                                icon={<ArrowRight />}
                              >
                                <Link href={step.href}>{step.cta}</Link>
                              </GlassButton>
                            </div>
                          </GlassAccordionContent>
                        </GlassAccordionItem>
                      ))}
                    </GlassAccordionList>
                    <GlassAccordionClose aria-label="Close" className="absolute end-3 top-3" />
                  </GlassAccordion>
                </div>
              </div>

              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Questions & Answers</p>
                <h2 className="mt-2 font-serif text-2xl tracking-tight text-foreground sm:text-3xl">Frequently Asked</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tiles step apart from the block and open smoothly as you inspect each topic.
                </p>
                <div className="relative isolate mt-6 flex min-h-[21rem] items-center justify-center rounded-3xl sm:min-h-[24rem]">
                  <ArchitecturalGrid cols={11} rows={9} />
                  <GlassAccordion variant="tiles" defaultValue={["accuracy"]} className="w-full max-w-md">
                    {FAQ_TILES.map((item) => (
                      <GlassAccordionItem key={item.value} value={item.value}>
                        <GlassAccordionTrigger>{item.question}</GlassAccordionTrigger>
                        <GlassAccordionContent>{item.answer}</GlassAccordionContent>
                      </GlassAccordionItem>
                    ))}
                  </GlassAccordion>
                </div>
                <details className="disclose mt-5 rounded-2xl border border-border bg-surface/80 p-4">
                  <summary className="cursor-pointer list-none font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground select-none">
                    Clinical Disclaimer &amp; Browser Engine Notes
                  </summary>
                  <div>
                    <div>
                      <p className="pt-3 text-sm leading-relaxed text-muted-foreground">
                        AI Doctor Assistance pairs WebGL2 optical refraction and Vanta Cells shading with offline-capable clinical intelligence and Supabase Postgres persistence. Always consult a licensed doctor in medical emergencies (102 / 108).
                      </p>
                    </div>
                  </div>
                </details>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Developer Spotlight Grid */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-3 sm:w-[calc(100%-3rem)] sm:px-4">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />
            <StaggeredGrid showFooter={false} />
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  )
}

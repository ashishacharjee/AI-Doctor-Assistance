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
  GlassActionButton,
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
    summary: "Search 400+ Indian medicines, compare pharmacy links, or scan packaging live with your camera.",
    href: "/medicines",
    cta: "Explore Medicines",
    metric: "400+ Meds",
  },
  doctors: {
    title: "Specialist Finder & Booking",
    summary: "Filter verified specialists across 17+ fields and schedule appointments with the interactive date reel.",
    href: "/doctors",
    cta: "Find a Doctor",
    metric: "17+ Fields",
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
      "Your input is checked immediately against critical emergency red flags (102/108), matched across 50+ clinical symptom profiles, and optionally refined by AI models when configured.",
  },
  {
    value: "ocr",
    question: "How do I scan a medicine strip?",
    answer:
      "Open Medicines → Camera Scan or Upload Image. Tesseract.js OCR extracts text directly in your browser and matches against 400+ Indian brands and OpenFDA records.",
  },
  {
    value: "booking",
    question: "Can I book a doctor appointment here?",
    answer:
      "Yes. On the Doctors page, tap Book on any doctor card to open the appointment dialog with the 3D Glass Date Reel and Slide-to-Confirm flow.",
  },
  {
    value: "privacy",
    question: "Is my personal health data stored?",
    answer:
      "Symptom queries, OCR scans, and health risk calculations are processed on demand for your session without requiring an account.",
  },
]

export default function HomePage() {
  const router = useRouter()
  const { openEmergency } = useSiteControls()
  const slideWrapRef = useRef<HTMLDivElement>(null)
  const [activeModule, setActiveModule] = useState<ModuleKey>("symptoms")

  // Connect Hero SlideToConfirm to pullPage so dragging leans the whole page in, and prefetch care routes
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
    const slider = slideWrapRef.current?.querySelector('[role="slider"]')
    const work = new Promise((resolve) => setTimeout(resolve, 260))
    const change = () => navigateAndWait("/symptoms")

    if (slider) {
      const started = sweepPage({
        ...sweepFrom(slider, "center"),
        under: null,
        colors: null,
        tune: { edge: 30, tones: 0.15, linger: 0.3, sink: 1, beat: 380 },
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
        const matches = searchMedicines(query).slice(0, 8)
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
        {/* 1. Hero Section — staged blur-to-crisp entrance + Slide-to-Explore pullPage/sweepPage */}
        <section className="relative overflow-hidden">
          <div className="relative mx-auto w-[calc(100%-2rem)] max-w-[1320px] border-x border-rail sm:w-[calc(100%-3rem)]">
            <div className="relative flex min-h-[max(560px,calc(88svh-var(--band,0px)))] flex-col items-center justify-center px-4 pt-16 pb-20 text-center sm:px-6 sm:pt-24 sm:pb-24">
              <ArchitecturalGrid cols={13} rows={7} className="opacity-70" />

              <div className="enter mb-6 flex flex-wrap items-center justify-center gap-3" style={{ "--d": "0.05s" } as React.CSSProperties}>
                <button
                  type="button"
                  onClick={openEmergency}
                  className="press inline-flex cursor-pointer items-center gap-2 rounded-full border border-border bg-surface/80 px-3.5 py-1.5 text-xs font-medium text-foreground shadow-sm backdrop-blur-md"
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
                className="enter font-serif text-[40px] leading-[1.04] tracking-[-0.02em] text-balance text-foreground sm:text-[clamp(44px,6vw,84px)]"
                style={{ "--d": "0.18s" } as React.CSSProperties}
              >
                Your Health, Intelligently Guided.
              </h1>

              <p
                className="enter mt-5 max-w-[48ch] text-base leading-relaxed text-balance text-muted-foreground sm:text-[19px]"
                style={{ "--d": "0.32s", "--rise": "12px" } as React.CSSProperties}
              >
                Describe symptoms, scan medicine labels with live OCR, discover specialists, and score health risks — built with tactile WebGL2 Liquid Glass.
              </p>

              {/* Hero Slide to Confirm (copies liquidglass.onemorethink.dev hero slider!) */}
              <div
                className="enter mt-10 flex w-full justify-center"
                style={{ "--d": "0.46s", "--rise": "12px" } as React.CSSProperties}
              >
                <div
                  ref={slideWrapRef}
                  data-sweep-keep=""
                  className="-mx-20 -mt-12 -mb-28 box-content w-full max-w-[min(24rem,calc(100vw-3rem))] rounded-[80px] px-20 pt-12 pb-28"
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

              {/* Action Buttons (pull & liquid cohesion when dragged together) */}
              <div
                className="enter mt-6 flex flex-wrap items-center justify-center gap-3"
                style={{ "--d": "0.58s", "--rise": "10px" } as React.CSSProperties}
              >
                <GlassButton
                  asChild
                  material="tinted"
                  size="lg"
                  className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  icon={<ArrowRight />}
                >
                  <Link href="/symptoms">Talk to AI Doctor</Link>
                </GlassButton>
                <GlassButton asChild size="lg" tint={0.35} icon={<Search />} iconPosition="start">
                  <Link href="/medicines">Search Medicines</Link>
                </GlassButton>
                <GlassButton asChild size="lg" tint={0.35} icon={<UserCheck />} iconPosition="start">
                  <Link href="/doctors">Find Doctors</Link>
                </GlassButton>
              </div>
            </div>
          </div>
        </section>

        {/* 2. Unified Multi-Layer GlassSearch (droplets bud off empty field, melt on typing) */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-2rem)] max-w-[1320px] border-x border-rail px-6 py-20 sm:w-[calc(100%-3rem)] sm:py-28">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <div className="mx-auto max-w-2xl text-center">
              <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Instant Unified Lookup</p>
              <h2 className="mt-2 font-serif text-3xl tracking-tight text-foreground sm:text-4xl">
                Search medicines, symptoms, or specialties
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                Focus the field to watch its layers bud off as droplets, or type to search all 400+ medicines, symptoms, and specialists at once.
              </p>
            </div>

            <div className="relative isolate mx-auto mt-10 flex min-h-[220px] w-full max-w-xl items-start justify-center pt-6">
              <ArchitecturalGrid cols={13} rows={5} />
              <GlassSearch
                label="Global healthcare search"
                placeholder="Search Paracetamol, Fever, Cardiology..."
                layers={searchLayers}
                layersAfter={900}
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

        {/* 3. Architectural Metrics (Fig 0.1 / 0.2 / 0.3 — copied from liquidglass.onemorethink.dev) */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-2rem)] max-w-[1320px] border-x border-rail px-6 py-24 sm:w-[calc(100%-3rem)] sm:px-10 md:py-32">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <h2 className="mx-auto max-w-[22ch] text-center font-serif text-3xl leading-[1.08] tracking-tight text-balance text-foreground sm:text-[46px]">
              Comprehensive care, built for speed
            </h2>

            <div className="mt-16 grid gap-12 md:mt-20 md:grid-cols-3 md:gap-8">
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs text-muted-foreground">Fig 0.1</p>
                <p className="mt-5 text-[56px] leading-none font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-[72px]">
                  400+
                </p>
                <p className="mt-4 text-lg font-medium text-foreground">Medicines & OCR</p>
                <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Search Indian brands, generics, side effects, and scan bottle labels directly with your camera.
                </p>
              </div>
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs text-muted-foreground">Fig 0.2</p>
                <p className="mt-5 text-[56px] leading-none font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-[72px]">
                  17+
                </p>
                <p className="mt-4 text-lg font-medium text-foreground">Medical Specialties</p>
                <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Discover specialists by city or symptom and book appointments using the 3D Glass Date Reel.
                </p>
              </div>
              <div className="flex flex-col items-center text-center">
                <p className="font-mono text-xs text-muted-foreground">Fig 0.3</p>
                <p className="mt-5 text-[56px] leading-none font-semibold tracking-[-0.04em] text-foreground tabular-nums sm:text-[72px]">
                  24/7
                </p>
                <p className="mt-4 text-lg font-medium text-foreground">AI Triage & Risk</p>
                <p className="mt-2 max-w-[30ch] text-sm leading-relaxed text-muted-foreground">
                  Instant differential insights, Dr. AI follow-ups, emergency 102/108 alerts, and risk scoring.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 4. Live Marquee Backdrop + GlassCard `live` + GlassTabs + GlassActionButton */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-2rem)] max-w-[1320px] border-x border-rail px-4 py-20 sm:w-[calc(100%-3rem)] sm:px-10 sm:py-28">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <div className="mx-auto max-w-xl text-center mb-12">
              <h2 className="font-serif text-3xl tracking-tight text-foreground sm:text-4xl">
                Interactive Care Modules
              </h2>
              <p className="mt-3 text-sm text-muted-foreground sm:text-base">
                Switch between modules with the travelling magnifying lens — the live glass cards refract the moving colour bands underneath.
              </p>
            </div>

            <div className="wipe relative flex flex-col items-center justify-center gap-6 overflow-hidden rounded-[28px] py-12 px-4">
              {/* Moving CSS pills behind the live GlassCards */}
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
                {/* Small live status GlassCard */}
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
                    <p className="mt-1 text-xs opacity-70">WebGL2 Glass + Real APIs</p>
                  </div>
                  <div className="flex items-center gap-2 text-xs font-medium opacity-75">
                    <Camera className="size-3.5" />
                    <span>OCR & Voice Ready</span>
                  </div>
                </GlassCard>

                {/* Active module detail GlassCard */}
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
                    <GlassActionButton
                      size="lg"
                      material="tinted"
                      className="bg-[#0a6cff] text-white"
                      pendingLabel="Opening"
                      successLabel="Opened"
                      onAction={async () => {
                        await new Promise((r) => setTimeout(r, 350))
                      }}
                      sweep={{
                        from: "center",
                        colors: ["#0b3fb8", "#0a6cff", "#5aa9ff", "#d6e9ff"],
                        tune: { edge: 30, tones: 0.15, linger: 0.3, sink: 1, beat: 380 },
                        change: () => navigateAndWait(mod.href),
                      }}
                    >
                      {mod.cta}
                    </GlassActionButton>
                    <GlassButton
                      size="lg"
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

        {/* 5. GlassAccordion (Pills -> Cards AND Tiles that part) */}
        <section className="border-t border-rail">
          <div className="relative mx-auto w-[calc(100%-2rem)] max-w-[1320px] border-x border-rail px-6 py-24 sm:w-[calc(100%-3rem)] sm:px-10">
            <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
            <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

            <div className="grid gap-14 lg:grid-cols-2 lg:items-start">
              {/* Pills Accordion */}
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Care Workflow</p>
                <h2 className="mt-2 font-serif text-3xl tracking-tight text-foreground">How It Works</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tap any pill to expand it into a full guide card with step-by-step navigation.
                </p>
                <div className="relative isolate mt-6 flex min-h-[24rem] items-center justify-center rounded-3xl">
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
                              <GlassButton asChild size="sm" material="tinted" className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" icon={<ArrowRight />}>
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

              {/* Tiles Accordion */}
              <div>
                <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">Questions & Answers</p>
                <h2 className="mt-2 font-serif text-3xl tracking-tight text-foreground">Frequently Asked</h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  Tiles step apart from the block and bounce open as you inspect each topic.
                </p>
                <div className="relative isolate mt-6 flex min-h-[24rem] items-center justify-center rounded-3xl">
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
                        AI Doctor Assistance uses WebGL2 optical refraction with graceful CSS glass fallbacks across Chrome, Safari, Firefox, and Edge. All symptom triage, drug interactions, and OCR labels are educational clinical aids — call 102 or 108 immediately in acute emergencies.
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
          <div className="relative mx-auto w-[calc(100%-2rem)] max-w-[1320px] border-x border-rail px-4 sm:w-[calc(100%-3rem)]">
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

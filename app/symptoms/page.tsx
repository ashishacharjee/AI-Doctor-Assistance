"use client"

import React, { Suspense, useEffect, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import {
  Activity,
  AlertTriangle,
  Brain,
  CheckCircle,
  Heart,
  MessageCircle,
  Mic,
  Phone,
  Pill,
  RotateCcw,
  Search,
  Stethoscope,
} from "lucide-react"
import {
  GlassActionButton,
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassCard,
  GlassTabs,
} from "@/components/liquid-glass"
import { Checkbox } from "@/components/liquid-glass/controls/Checkbox"
import {
  GlassDialog,
  GlassDialogClose,
  GlassDialogContent,
  GlassDialogDescription,
  GlassDialogFooter,
  GlassDialogTitle,
} from "@/components/liquid-glass/glass-dialog"
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input"
import { GlassSelect } from "@/components/liquid-glass/glass-select"
import { toast } from "@/components/liquid-glass/glass-toast"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Navbar } from "@/components/navbar"
import { SiteFooter } from "@/components/site-footer"
import { ArchitecturalGrid } from "@/components/architectural-grid"
import { VoiceInput } from "@/components/voice-input"
import { AIDocChat } from "@/components/ai-doc-chat"
import { EmergencyAlert } from "@/components/emergency-alert"
import { CircuitBoard } from "@/components/ui/circuit-board"
import { detectEmergency } from "@/lib/emergency-detector"
import { useSiteControls } from "@/components/providers"
import { saveSymptomAssessmentToSupabase } from "@/lib/supabase/database"
import { playSoftAlert, playSuccessChime } from "@/lib/sound-effects"

interface SymptomCategory {
  name: string
  icon: React.ReactNode
  symptoms: string[]
}

const symptomCategories: SymptomCategory[] = [
  {
    name: "Respiratory",
    icon: <Activity className="h-5 w-5" />,
    symptoms: ["Cough", "Sore Throat", "Runny Nose", "Shortness of Breath", "Wheezing"],
  },
  {
    name: "Digestive & Liver",
    icon: <Heart className="h-5 w-5" />,
    symptoms: [
      "Nausea",
      "Vomiting",
      "Diarrhea",
      "Stomach Pain",
      "Heartburn",
      "Bloating",
      "Constipation",
      "Loss of Appetite",
      "Yellow Eyes",
    ],
  },
  {
    name: "Neurological",
    icon: <Brain className="h-5 w-5" />,
    symptoms: ["Headache", "Dizziness", "Fatigue", "Insomnia", "Anxiety", "Blurred Vision", "Numbness", "Stiff Neck"],
  },
  {
    name: "Fever & General",
    icon: <Activity className="h-5 w-5" />,
    symptoms: ["Fever", "Chills", "Sweating", "Muscle Pain", "Joint Pain", "Night Sweats"],
  },
  {
    name: "Urinary & Renal",
    icon: <Activity className="h-5 w-5" />,
    symptoms: ["Painful Urination", "Frequent Urination", "Back Pain", "Dark Urine"],
  },
  {
    name: "Skin & Allergy / ENT",
    icon: <Stethoscope className="h-5 w-5" />,
    symptoms: [
      "Rash",
      "Itching",
      "Swelling",
      "Sneezing",
      "Eye Redness",
      "Eye Pain",
      "Ear Pain",
      "Loss of Smell",
      "Difficulty Swallowing",
      "Dry Mouth",
    ],
  },
]

const DURATION_OPTIONS = [
  { value: "today", label: "Started today (< 24h)" },
  { value: "2-3-days", label: "2 to 3 days" },
  { value: "4-7-days", label: "4 to 7 days" },
  { value: "over-week", label: "More than a week" },
]

const AGE_GROUP_OPTIONS = [
  { value: "adult", label: "Adult (18–59 yrs)" },
  { value: "pediatric", label: "Child / Teen (< 18 yrs)" },
  { value: "senior", label: "Senior (60+ yrs)" },
]

const SEVERITY_OPTIONS = [
  { value: "mild", label: "Mild (manageable)" },
  { value: "moderate", label: "Moderate (disruptive)" },
  { value: "severe", label: "Severe (intense)" },
]

interface AnalysisCondition {
  name: string
  probability: number
  description: string
  severity: string
  medicines?: string[]
  matchedSymptoms?: string[]
  recommendedTests?: string[]
  specialist?: string
}

interface AnalysisResult {
  conditions: AnalysisCondition[]
  recommendations: string[]
  severity: string
  disclaimer: string
  aiStatus?: string
  emergencyLevel?: "none" | "warning" | "critical"
  parsedSymptoms?: string[]
  negatedSymptoms?: string[]
  followUpQuestions?: string[]
  redFlags?: string[]
  vitalsSummary?: string
}

export default function SymptomsPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Navbar />
          <div className="mx-auto max-w-4xl px-4 py-20 text-center text-muted-foreground">Loading symptom analyzer...</div>
        </div>
      }
    >
      <SymptomsPageContent />
    </Suspense>
  )
}

function SymptomsPageContent() {
  const searchParams = useSearchParams()
  const { openEmergency } = useSiteControls()

  const [activeTab, setActiveTab] = useState<"search" | "browse" | "analysis" | "chat">("search")
  const [quickSymptom, setQuickSymptom] = useState("")
  const [notes, setNotes] = useState("")
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([])
  const [duration, setDuration] = useState<string | null>("2-3-days")
  const [ageGroup, setAgeGroup] = useState<string | null>("adult")
  const [severityHint, setSeverityHint] = useState<string | null>("moderate")
  const [chatInitialPrompt, setChatInitialPrompt] = useState<string>("")
  const [inputInvalid, setInputInvalid] = useState(false)

  const [analysisResult, setAnalysisResult] = useState<AnalysisResult | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [showVoiceDialog, setShowVoiceDialog] = useState(false)
  const [isRecording, setIsRecording] = useState(false)
  const [emergencyDismissed, setEmergencyDismissed] = useState(false)
  const resultsRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const tabParam = searchParams.get("tab")
    const chatParam = searchParams.get("chat")
    const qParam = searchParams.get("q")

    if (chatParam === "1" || tabParam === "chat") {
      setActiveTab("chat")
    } else if (tabParam === "browse" || tabParam === "analysis" || tabParam === "search") {
      setActiveTab(tabParam)
    }

    if (qParam) {
      setQuickSymptom(qParam)
      setSelectedSymptoms((prev) => (prev.includes(qParam) ? prev : [...prev, qParam]))
    }
  }, [searchParams])

  const combinedInputText = [quickSymptom, notes, ...selectedSymptoms].filter(Boolean).join(", ")
  const emergencyCheck = detectEmergency(combinedInputText)

  useEffect(() => {
    if (emergencyCheck.level !== "none") {
      setEmergencyDismissed(false)
    }
  }, [emergencyCheck.level])

  const handleSymptomToggle = (symptom: string) => {
    setInputInvalid(false)
    setSelectedSymptoms((prev) => (prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom]))
  }

  const runAnalysis = async () => {
    const parts = [
      ...selectedSymptoms,
      ...quickSymptom
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
      ...notes
        .split(/[,\n]/)
        .map((s) => s.trim())
        .filter(Boolean),
    ]

    if (parts.length === 0) {
      setInputInvalid(true)
      playSoftAlert()
      toast.warning("Please enter or select at least one symptom")
      throw new Error("Please enter or select at least one symptom")
    }

    setInputInvalid(false)
    setIsAnalyzing(true)
    setAnalysisResult(null)

    if (emergencyCheck.level === "critical") {
      playSoftAlert()
      toast.error("Critical symptom detected", {
        description: "Please consider calling 102 (Ambulance) or 108 immediately.",
        action: { label: "Helplines", onAction: openEmergency },
      })
    }

    try {
      const response = await fetch("/api/analyze-symptoms/", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          symptoms: parts,
          duration,
          ageGroup,
          severityHint,
        }),
      })

      if (!response.ok) throw new Error("Analysis request failed")
      const result: AnalysisResult = await response.json()
      setAnalysisResult(result)
      setActiveTab("analysis")
      playSuccessChime()
      void saveSymptomAssessmentToSupabase({
        symptoms: parts,
        duration,
        ageGroup,
        severity: result.severity,
        emergencyLevel: emergencyCheck.level,
        conditions: result.conditions || [],
        recommendations: result.recommendations || [],
        aiMode: result.aiStatus,
      })
      toast.success("Symptom analysis ready", {
        description: `Top match: ${result.conditions?.[0]?.name ?? "Assessment complete"}`,
      })
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
      }, 120)
    } catch (error) {
      console.error("Analysis error:", error)
      toast.error("Could not complete analysis", { description: "Showing offline clinical fallback." })
      setAnalysisResult({
        conditions: [
          {
            name: "Common Viral Illness",
            probability: 65,
            description: "General symptom pattern consistent with a mild self-limiting viral illness.",
            severity: "mild",
            medicines: ["Paracetamol", "Electral ORS"],
          },
        ],
        recommendations: [
          "Rest and maintain hydration",
          "Monitor symptoms over the next 24–48 hours",
          "Consult a qualified doctor if symptoms worsen",
        ],
        severity: "mild",
        disclaimer:
          "Informational only. Not a substitute for professional medical diagnosis. In emergencies call 102 or 108.",
      })
      setActiveTab("analysis")
    } finally {
      setIsAnalyzing(false)
    }
  }

  return (
    <div className="min-h-screen bg-transparent text-foreground">
      <Navbar />

      <main className="mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-3.5 py-8 sm:w-[calc(100%-3rem)] sm:px-8 sm:py-12">
        {/* Header */}
        <header className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2">
            <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-sky-600 px-2.5 text-xs font-semibold text-white">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-sky-200" />
              Triage
            </span>
            <span className="text-xs font-medium text-muted-foreground">Instant Symptom & Chat Guidance</span>
          </div>
          <h1 className="font-serif text-3xl tracking-tight text-foreground sm:text-5xl">
            AI Symptom Analysis
          </h1>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            Describe symptoms by text or voice, combine categories, and review probable conditions, OTC suggestions, and next steps.
          </p>
        </header>

        {/* Emergency Detector Alert */}
        {!emergencyDismissed && emergencyCheck.level !== "none" && (
          <div className="mx-auto mt-6 max-w-4xl">
            <EmergencyAlert emergency={emergencyCheck} onDismiss={() => setEmergencyDismissed(true)} />
          </div>
        )}

        {/* Medical Disclaimer */}
        <div className="mx-auto mt-6 max-w-4xl rounded-2xl border border-border bg-surface/80 px-5 py-3.5 text-sm backdrop-blur-md">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-amber-500" />
            <p className="text-muted-foreground">
              <strong className="text-foreground">Important:</strong> Informational only, not a replacement for professional medical care. In emergencies call{" "}
              <button type="button" onClick={openEmergency} className="font-semibold text-foreground underline underline-offset-4">
                102 or 108
              </button>
              .
            </p>
          </div>
        </div>

        {/* Travelling GlassTabs Switcher */}
        <div className="mt-8 max-w-full overflow-x-auto pb-2">
          <div className="mx-auto w-max">
            <GlassTabs
              aria-label="Symptom analysis sections"
              size="lg"
              value={activeTab}
              onValueChange={setActiveTab}
              options={[
                { value: "search", label: "Describe", icon: <Search /> },
                { value: "browse", label: "Categories", icon: <Activity /> },
                { value: "analysis", label: "Analysis", icon: <Stethoscope /> },
                { value: "chat", label: "Dr. AI Chat", icon: <MessageCircle /> },
              ]}
            />
          </div>
        </div>

        {/* TAB 1: SEARCH & INPUT */}
        {activeTab === "search" && (
          <section className="relative isolate mx-auto mt-8 max-w-4xl">
            <div className="rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md sm:p-8">
              <div className="relative isolate overflow-hidden rounded-2xl border border-border/60 bg-muted/30 p-5 sm:p-7">
                <ArchitecturalGrid cols={13} rows={5} className="opacity-60" />

                <div className="space-y-5">
                  <Field invalid={inputInvalid} className="relative">
                    <FieldLabel className="mb-2 block text-sm font-medium text-foreground">
                      Primary Symptom or Query
                    </FieldLabel>
                    <GlassInput
                      size="lg"
                      value={quickSymptom}
                      onValueChange={(val) => {
                        setQuickSymptom(val)
                        if (val.trim()) setInputInvalid(false)
                      }}
                      start={<Search className="size-4" />}
                      placeholder="e.g., Headache, fever, sore throat..."
                      clearLabel="Clear symptom input"
                      className="w-full"
                    />
                    <div className="mt-2">
                      <GlassInputError match={inputInvalid}>
                        Enter at least one symptom or pick from Categories below.
                      </GlassInputError>
                    </div>
                  </Field>

                  <div>
                    <label htmlFor="symptom-notes" className="mb-2 block text-sm font-medium text-foreground">
                      Additional Context (optional)
                    </label>
                    <Textarea
                      id="symptom-notes"
                      placeholder="Describe onset, temperature, triggers, or related feelings..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="min-h-[96px] rounded-2xl bg-background/80"
                    />
                  </div>

                  {/* Select duration, age group & severity with gooey GlassSelect */}
                  <div className="grid gap-4 sm:grid-cols-3">
                    <GlassSelect
                      label="Symptom Duration"
                      options={DURATION_OPTIONS}
                      value={duration}
                      onValueChange={setDuration}
                      className="w-full"
                    />
                    <GlassSelect
                      label="Patient Group"
                      options={AGE_GROUP_OPTIONS}
                      value={ageGroup}
                      onValueChange={setAgeGroup}
                      className="w-full"
                    />
                    <GlassSelect
                      label="Symptom Severity"
                      options={SEVERITY_OPTIONS}
                      value={severityHint}
                      onValueChange={setSeverityHint}
                      className="w-full"
                    />
                  </div>

                  {/* Selected chips */}
                  {selectedSymptoms.length > 0 && (
                    <div>
                      <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                        Selected Symptoms ({selectedSymptoms.length})
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {selectedSymptoms.map((s) => (
                          <Badge
                            key={s}
                            variant="secondary"
                            onClick={() => handleSymptomToggle(s)}
                            className="cursor-pointer rounded-full px-3 py-1 hover:bg-rose-500/15 hover:text-rose-600"
                          >
                            {s} ×
                          </Badge>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Row of 48px Glass Controls (per docs/layout.md) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <GlassButtonGroup aria-label="Input helpers" size="lg">
                      <GlassButtonGroupItem
                        reveal="Voice Input"
                        onClick={() => setShowVoiceDialog(true)}
                      >
                        <Mic />
                      </GlassButtonGroupItem>
                      <GlassButtonGroupItem
                        reveal="Clear All"
                        onClick={() => {
                          setQuickSymptom("")
                          setNotes("")
                          setSelectedSymptoms([])
                          setInputInvalid(false)
                        }}
                      >
                        <RotateCcw />
                      </GlassButtonGroupItem>
                      <GlassButtonGroupItem reveal="102 / 108" onClick={openEmergency}>
                        <Phone />
                      </GlassButtonGroupItem>
                    </GlassButtonGroup>

                    <GlassActionButton
                      size="lg"
                      material="tinted"
                      className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      pendingLabel="Analyzing"
                      successLabel="Analyzed"
                      errorLabel="Add symptoms"
                      resetAfter={1600}
                      onAction={runAnalysis}
                    >
                      Analyze Symptoms
                    </GlassActionButton>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* TAB 2: BROWSE CATEGORIES */}
        {activeTab === "browse" && (
          <section className="mx-auto mt-8 max-w-5xl space-y-6">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
              {symptomCategories.map((cat) => (
                <div
                  key={cat.name}
                  className="rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md"
                >
                  <div className="mb-4 flex items-center gap-2.5">
                    <span className="flex size-9 items-center justify-center rounded-xl bg-muted text-foreground">
                      {cat.icon}
                    </span>
                    <h2 className="font-serif text-xl text-foreground">{cat.name}</h2>
                  </div>
                  <div className="flex flex-col gap-3">
                    {cat.symptoms.map((sym) => (
                      <div key={sym} className="flex items-center justify-between rounded-xl px-2 py-1 hover:bg-muted/50">
                        <Checkbox
                          label={sym}
                          size="sm"
                          checked={selectedSymptoms.includes(sym)}
                          onChange={(checked) => {
                            setSelectedSymptoms((prev) =>
                              checked ? (prev.includes(sym) ? prev : [...prev, sym]) : prev.filter((x) => x !== sym),
                            )
                          }}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {selectedSymptoms.length > 0 && (
              <div className="flex flex-col items-center justify-between gap-4 rounded-3xl border border-border bg-surface/90 p-6 shadow-sm backdrop-blur-md sm:flex-row">
                <div>
                  <p className="text-base font-medium text-foreground">
                    {selectedSymptoms.length} symptom{selectedSymptoms.length === 1 ? "" : "s"} selected
                  </p>
                  <p className="text-sm text-muted-foreground">{selectedSymptoms.join(", ")}</p>
                </div>
                <GlassActionButton
                  size="lg"
                  material="tinted"
                  className="bg-[#0a6cff] text-white"
                  pendingLabel="Analyzing"
                  successLabel="Ready"
                  resetAfter={1400}
                  onAction={runAnalysis}
                >
                  Analyze Selected
                </GlassActionButton>
              </div>
            )}
          </section>
        )}

        {/* TAB 3: AI ANALYSIS RESULTS */}
        {activeTab === "analysis" && (
          <section ref={resultsRef} className="mx-auto mt-8 max-w-4xl space-y-6">
            {isAnalyzing && (
              <div className="flex flex-col items-center justify-center rounded-3xl border border-border bg-surface/90 py-14 px-6 text-center">
                <div className="w-full max-w-[400px] overflow-hidden">
                  <CircuitBoard
                    width={400}
                    height={260}
                    nodes={[
                      { id: "symptoms", x: 50, y: 130, label: "Symptoms", status: "active" as const },
                      { id: "ai", x: 200, y: 65, label: "AI Engine", status: "processing" as const, size: "lg" as const },
                      { id: "validate", x: 200, y: 195, label: "Safety", status: "processing" as const },
                      { id: "diagnose", x: 350, y: 130, label: "Insights", status: "active" as const },
                    ]}
                    connections={[
                      { from: "symptoms", to: "ai", animated: true },
                      { from: "symptoms", to: "validate", animated: true },
                      { from: "ai", to: "diagnose", animated: true },
                      { from: "validate", to: "diagnose", animated: true },
                    ]}
                  />
                </div>
                <p className="mt-6 text-base font-medium text-foreground animate-pulse">Analyzing your symptom profile...</p>
                <p className="mt-1 text-xs text-muted-foreground">Cross-checking differential conditions and safety flags</p>
              </div>
            )}

            {!isAnalyzing && analysisResult && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-border bg-surface/90 p-6">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Assessment Severity
                    </p>
                    <p className="mt-1 font-serif text-2xl capitalize text-foreground">
                      {analysisResult.severity} Priority
                    </p>
                    {analysisResult.aiStatus && (
                      <p className="mt-1 text-xs text-muted-foreground">{analysisResult.aiStatus}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <GlassButton
                      size="md"
                      onClick={() => {
                        const topNames = analysisResult.conditions.slice(0, 2).map((c) => c.name).join(" or ")
                        const symSummary = (analysisResult.parsedSymptoms || []).join(", ") || combinedInputText
                        setChatInitialPrompt(
                          `I have ${symSummary} (${duration ?? "2-3 days"}). Symptom checker highlighted ${topNames}. Can you clarify what I should check next?`,
                        )
                        setActiveTab("chat")
                      }}
                      icon={<MessageCircle />}
                      iconPosition="start"
                    >
                      Ask Dr. AI Follow-up
                    </GlassButton>
                    <GlassButton asChild pull={false} size="md" material="tinted" className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" icon={<Stethoscope />} iconPosition="start">
                      <Link href="/doctors">Find Doctors</Link>
                    </GlassButton>
                  </div>
                </div>

                {(analysisResult.vitalsSummary ||
                  (analysisResult.parsedSymptoms && analysisResult.parsedSymptoms.length > 0) ||
                  (analysisResult.negatedSymptoms && analysisResult.negatedSymptoms.length > 0)) && (
                  <div className="rounded-3xl border border-border bg-surface/85 p-4 text-xs">
                    <div className="flex flex-wrap items-center gap-2">
                      {analysisResult.vitalsSummary && (
                        <span className="inline-flex items-center rounded-full bg-sky-500/15 px-3 py-1 font-semibold text-sky-700 dark:text-sky-300">
                          Vitals: {analysisResult.vitalsSummary}
                        </span>
                      )}
                      {analysisResult.parsedSymptoms && analysisResult.parsedSymptoms.length > 0 && (
                        <span className="inline-flex items-center rounded-full bg-emerald-500/15 px-3 py-1 font-medium text-emerald-700 dark:text-emerald-300">
                          Active: {analysisResult.parsedSymptoms.join(", ")}
                        </span>
                      )}
                      {analysisResult.negatedSymptoms && analysisResult.negatedSymptoms.length > 0 && (
                        <span className="inline-flex items-center rounded-full bg-muted px-3 py-1 font-medium text-muted-foreground">
                          Negated (excluded): {analysisResult.negatedSymptoms.join(", ")}
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* Possible Conditions inside frosted GlassCards over ambient colour strip */}
                <div className="relative isolate overflow-hidden rounded-3xl p-4 sm:p-6" style={{ background: "linear-gradient(135deg, rgba(14,165,233,0.16), rgba(16,185,129,0.14), rgba(244,63,94,0.12))" }}>
                  <h2 className="mb-4 font-serif text-2xl text-foreground">Possible Conditions</h2>
                  <div className="grid gap-4">
                    {analysisResult.conditions?.map((cond, idx) => (
                      <GlassCard key={idx} className="p-5 sm:p-6">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <h3 className="font-serif text-xl">{cond.name}</h3>
                            <p className="mt-1 text-sm opacity-75">{cond.description}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-current/10 px-3 py-1 text-xs font-semibold tabular-nums">
                              {cond.probability}% match
                            </span>
                            <span className="rounded-full bg-current/10 px-3 py-1 text-xs capitalize">
                              {cond.severity}
                            </span>
                            {cond.specialist && (
                              <Link
                                href="/doctors"
                                className="rounded-full border border-current/25 px-3 py-1 text-xs font-medium hover:underline"
                              >
                                {cond.specialist}
                              </Link>
                            )}
                          </div>
                        </div>

                        {cond.matchedSymptoms && cond.matchedSymptoms.length > 0 && (
                          <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-semibold opacity-70">Matched clues:</span>
                            {cond.matchedSymptoms.map((ms) => (
                              <span key={ms} className="rounded-full bg-current/10 px-2.5 py-0.5 capitalize">
                                {ms}
                              </span>
                            ))}
                          </div>
                        )}

                        {cond.recommendedTests && cond.recommendedTests.length > 0 && (
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-xs">
                            <span className="font-semibold opacity-70">Suggested Tests:</span>
                            {cond.recommendedTests.map((t) => (
                              <span key={t} className="rounded-full border border-current/20 px-2.5 py-0.5 opacity-90">
                                {t}
                              </span>
                            ))}
                          </div>
                        )}

                        {cond.medicines && cond.medicines.length > 0 && (
                          <div className="mt-4 flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-semibold opacity-70">
                              <Pill className="size-3.5" />
                              Suggested Care / Meds:
                            </span>
                            {cond.medicines.map((med, i) => {
                              const normalizedMed = med.trim().toLowerCase()
                              const isCareAction =
                                /^(consult|seek|urgent|call|avoid|plenty|15g|hydration|rest|counseling|meditation|salt water|4-7-8|steam|fiber|betadine)/i.test(
                                  normalizedMed,
                                )
                              const queryTerm = med.replace(/\s*\([^)]*\)/g, "").trim()
                              return isCareAction ? (
                                <span
                                  key={i}
                                  className="inline-flex h-8 items-center rounded-full border border-current/20 px-3 text-xs font-medium opacity-85"
                                >
                                  {med}
                                </span>
                              ) : (
                                <GlassButton key={i} asChild pull={false} size="sm">
                                  <Link href={`/medicines?q=${encodeURIComponent(queryTerm || med)}`}>{med}</Link>
                                </GlassButton>
                              )
                            })}
                          </div>
                        )}
                      </GlassCard>
                    ))}
                  </div>
                </div>

                {analysisResult.followUpQuestions && analysisResult.followUpQuestions.length > 0 && (
                  <div className="rounded-3xl border border-border bg-surface/90 p-5 sm:p-6">
                    <h3 className="flex items-center gap-2 font-serif text-lg text-foreground">
                      <MessageCircle className="size-4 text-sky-500" />
                      Clarifying Questions (Click to Discuss in Dr. AI Chat)
                    </h3>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {analysisResult.followUpQuestions.map((q, idx) => (
                        <GlassButton
                          key={idx}
                          size="sm"
                          material="clear"
                          onClick={() => {
                            const topName = analysisResult.conditions[0]?.name || "these symptoms"
                            setChatInitialPrompt(`Regarding ${topName}: ${q}`)
                            setActiveTab("chat")
                          }}
                        >
                          {q}
                        </GlassButton>
                      ))}
                    </div>
                  </div>
                )}

                {/* Recommendations */}
                <div className="rounded-3xl border border-border bg-surface/90 p-6">
                  <h3 className="flex items-center gap-2 font-serif text-xl text-foreground">
                    <CheckCircle className="size-5 text-emerald-500" />
                    Recommended Next Steps
                  </h3>
                  <ul className="mt-4 space-y-2.5">
                    {analysisResult.recommendations?.map((rec, i) => (
                      <li key={i} className="flex items-start gap-2.5 text-sm text-muted-foreground">
                        <span className="mt-1.5 size-1.5 shrink-0 rounded-full bg-foreground" />
                        <span>{rec}</span>
                      </li>
                    ))}
                  </ul>
                  <details className="disclose mt-5 rounded-2xl border border-border bg-muted/40 p-3.5">
                    <summary className="cursor-pointer list-none font-mono text-xs font-semibold uppercase tracking-wider text-muted-foreground select-none">
                      How Triage Confidence &amp; Red Flags Are Scored
                    </summary>
                    <p className="pt-2.5 text-xs leading-relaxed text-muted-foreground">
                      Weighted clinical matching scores duration, age bracket, and symptom combinations while scanning separately for emergency red-flag phrases. Always consult a licensed clinician before initiating new medications.
                    </p>
                  </details>
                  <p className="mt-5 border-t border-border pt-4 text-xs text-muted-foreground">
                    {analysisResult.disclaimer}
                  </p>
                </div>
              </div>
            )}

            {!isAnalyzing && !analysisResult && (
              <div className="rounded-3xl border border-border bg-surface/85 p-12 text-center">
                <Brain className="mx-auto mb-4 size-12 text-muted-foreground" />
                <h2 className="font-serif text-2xl text-foreground">No Analysis Yet</h2>
                <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                  Describe your symptoms or select from symptom categories to generate an instant health analysis.
                </p>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <GlassButton size="md" material="tinted" className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900" onClick={() => setActiveTab("search")} icon={<Search />} iconPosition="start">
                    Describe Symptoms
                  </GlassButton>
                  <GlassButton size="md" onClick={() => setActiveTab("browse")} icon={<Activity />} iconPosition="start">
                    Browse Categories
                  </GlassButton>
                </div>
              </div>
            )}
          </section>
        )}

        {/* TAB 4: DR. AI CHAT */}
        {activeTab === "chat" && (
          <section className="mx-auto mt-8 max-w-4xl">
            <AIDocChat initialPrompt={chatInitialPrompt} />
          </section>
        )}
      </main>

      {/* Voice Input GlassDialog */}
      <GlassDialog open={showVoiceDialog} onOpenChange={setShowVoiceDialog}>
        <GlassDialogContent>
          <GlassDialogTitle>Voice Symptom Input</GlassDialogTitle>
          <GlassDialogDescription>
            Choose a language and speak your symptoms clearly.
          </GlassDialogDescription>
          <VoiceInput
            isRecording={isRecording}
            onRecordingChange={setIsRecording}
            onTranscript={(text) => {
              setQuickSymptom((prev) => (prev ? `${prev}, ${text}` : text))
              setShowVoiceDialog(false)
              setActiveTab("search")
              toast.success("Voice transcript added")
            }}
          />
          <GlassDialogFooter>
            <GlassDialogClose>Done</GlassDialogClose>
          </GlassDialogFooter>
        </GlassDialogContent>
      </GlassDialog>

      <SiteFooter />
    </div>
  )
}

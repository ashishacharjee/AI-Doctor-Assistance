"use client"

import React, { useMemo, useState } from "react"
import Link from "next/link"
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  HeartPulse,
  Pill,
  Plus,
  RotateCcw,
  ShieldCheck,
  Stethoscope,
  X,
} from "lucide-react"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
} from "@/components/liquid-glass"
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input"
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider"
import { Switch } from "@/components/liquid-glass/controls/Switch"
import { Checkbox } from "@/components/liquid-glass/controls/Checkbox"
import { toast } from "@/components/liquid-glass/glass-toast"
import { Progress } from "@/components/ui/progress"
import { ArchitecturalGrid } from "@/components/architectural-grid"
import { useSiteControls } from "@/components/providers"
import { saveHealthRiskToSupabase } from "@/lib/supabase/database"
import { playSoftAlert, playSuccessChime } from "@/lib/sound-effects"

interface RiskAssessment {
  total_risk_score: number
  risk_level: string
  risk_factors: {
    age_risk: number
    bmi_risk: number
    blood_pressure_risk: number
    cholesterol_risk: number
    lifestyle_risk: number
    family_history_risk: number
  }
  recommendations: string[]
}

interface DrugInteraction {
  drug1: string
  drug2: string
  interaction_type: string
  severity: string
  description: string
}

const FAMILY_HISTORY_OPTIONS = [
  { id: "heart_disease", label: "Heart Disease" },
  { id: "diabetes", label: "Diabetes" },
  { id: "stroke", label: "Stroke" },
  { id: "cancer", label: "Cancer" },
  { id: "hypertension", label: "Hypertension" },
]

const QUICK_MEDS = ["Aspirin", "Warfarin", "Metformin", "Ibuprofen", "Enalapril", "Paracetamol"]

export function HealthRiskCalculator() {
  const { resolvedTheme } = useSiteControls()

  const [formData, setFormData] = useState({
    age: 35,
    bmi: 24.5,
    bp_systolic: 120,
    bp_diastolic: 80,
    cholesterol: 185,
    smoking: false,
    diabetes: false,
    family_history: [] as string[],
    current_medications: [] as string[],
  })

  const [medicationInput, setMedicationInput] = useState("")
  const [medInvalid, setMedInvalid] = useState(false)
  const [assessment, setAssessment] = useState<RiskAssessment | null>(null)
  const [drugInteractions, setDrugInteractions] = useState<DrugInteraction[]>([])
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const bmiTag = useMemo(() => {
    if (formData.bmi < 18.5) return "Underweight"
    if (formData.bmi < 25) return "Normal"
    if (formData.bmi < 30) return "Overweight"
    return "Obese"
  }, [formData.bmi])

  const bpTag = useMemo(() => {
    if (formData.bp_systolic >= 140 || formData.bp_diastolic >= 90) return "Elevated Stage 2"
    if (formData.bp_systolic >= 130 || formData.bp_diastolic >= 85) return "Elevated Stage 1"
    return "Normal"
  }, [formData.bp_systolic, formData.bp_diastolic])

  const handleFamilyHistoryChange = (condition: string, checked: boolean) => {
    setFormData((prev) => ({
      ...prev,
      family_history: checked
        ? prev.family_history.includes(condition)
          ? prev.family_history
          : [...prev.family_history, condition]
        : prev.family_history.filter((c) => c !== condition),
    }))
  }

  const addMedication = (value?: string) => {
    const trimmed = (value ?? medicationInput).trim()
    if (!trimmed) {
      if (!value) setMedInvalid(true)
      return
    }
    setMedInvalid(false)
    setFormData((prev) => {
      const exists = prev.current_medications.some((m) => m.toLowerCase() === trimmed.toLowerCase())
      if (exists) return prev
      return {
        ...prev,
        current_medications: [...prev.current_medications, trimmed],
      }
    })
    if (!value) setMedicationInput("")
  }

  const removeMedication = (med: string) => {
    setFormData((prev) => ({
      ...prev,
      current_medications: prev.current_medications.filter((m) => m !== med),
    }))
  }

  const handleReset = () => {
    setFormData({
      age: 35,
      bmi: 24.5,
      bp_systolic: 120,
      bp_diastolic: 80,
      cholesterol: 185,
      smoking: false,
      diabetes: false,
      family_history: [],
      current_medications: [],
    })
    setMedicationInput("")
    setMedInvalid(false)
    setAssessment(null)
    setDrugInteractions([])
    setErrorMessage(null)
  }

  const handleAssess = async () => {
    setErrorMessage(null)
    const response = await fetch("/api/health-risk-assessment/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(formData),
    })

    if (!response.ok) {
      const errData = await response.json().catch(() => ({}))
      const msg = errData.error || "Failed to calculate health risk assessment"
      setErrorMessage(msg)
      toast.error(msg)
      throw new Error(msg)
    }

    const data = await response.json()
    const nextAssessment: RiskAssessment | undefined = data?.assessment?.risk_assessment
    const nextInteractions: DrugInteraction[] = Array.isArray(data?.assessment?.drug_interactions)
      ? data.assessment.drug_interactions
      : []

    if (!nextAssessment) {
      const msg = "Invalid response returned by risk calculator"
      setErrorMessage(msg)
      toast.error(msg)
      throw new Error(msg)
    }

    setAssessment(nextAssessment)
    setDrugInteractions(nextInteractions)

    void saveHealthRiskToSupabase({
      ...formData,
      total_risk_score: nextAssessment.total_risk_score,
      risk_level: nextAssessment.risk_level,
      risk_factors: nextAssessment.risk_factors,
      drug_interactions: nextInteractions,
      recommendations: nextAssessment.recommendations,
    })

    if (nextInteractions.length > 0) {
      playSoftAlert()
      toast.warning(
        `${nextInteractions.length} medication interaction${nextInteractions.length > 1 ? "s" : ""} detected — review below.`,
      )
    } else if (nextAssessment.risk_level === "High" || nextAssessment.risk_level === "Very High") {
      playSoftAlert()
      toast.warning(`${nextAssessment.risk_level} risk profile (${nextAssessment.total_risk_score}/100)`)
    } else {
      playSuccessChime()
      toast.success(`Risk profile calculated: ${nextAssessment.risk_level} (${nextAssessment.total_risk_score}/100)`)
    }
  }

  const getRiskBadgeClasses = (level: string) => {
    switch (level) {
      case "Low":
        return "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30"
      case "Moderate":
        return "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30"
      case "High":
        return "bg-orange-500/15 text-orange-700 dark:text-orange-300 border-orange-500/30"
      case "Very High":
        return "bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30"
      default:
        return "bg-muted text-foreground border-border"
    }
  }

  const formatFactorLabel = (key: string) =>
    key
      .replace(/_/g, " ")
      .replace(/\b\w/g, (l) => l.toUpperCase())

  return (
    <div className="space-y-8">
      {/* Main Form Card */}
      <section className="rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md sm:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-border/70 pb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.12em] text-muted-foreground">
              <HeartPulse className="size-3.5 text-rose-500" />
              Preventive Risk &amp; Medication Screener
            </div>
            <h2 className="mt-1.5 font-serif text-2xl font-normal tracking-tight text-foreground sm:text-3xl">
              Clinical Biometrics &amp; History
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Adjust sliders with spring physics, toggle lifestyle factors, and screen current medications for interactions.
            </p>
          </div>
          <GlassButton
            type="button"
            size="sm"
            material="tinted"
            className="bg-muted text-foreground"
            onClick={handleReset}
            icon={<RotateCcw />}
            iconPosition="start"
          >
            Reset
          </GlassButton>
        </div>

        {/* Biometrics Grid using Liquid Glass RangeSlider */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Demographics</span>
              <span className="text-xs font-medium text-foreground">{formData.age} yrs</span>
            </div>
            <RangeSlider
              label="Age (years)"
              name="age"
              min={18}
              max={100}
              step={1}
              value={formData.age}
              onChange={(val) => setFormData((prev) => ({ ...prev, age: val }))}
              showValue
              theme={resolvedTheme}
            />
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Body Mass Index</span>
              <span className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-neutral-900">
                {bmiTag}
              </span>
            </div>
            <RangeSlider
              label="BMI (kg/m²)"
              name="bmi"
              min={15}
              max={50}
              step={0.1}
              value={formData.bmi}
              onChange={(val) => setFormData((prev) => ({ ...prev, bmi: Number(val.toFixed(1)) }))}
              showValue
              theme={resolvedTheme}
            />
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Blood Pressure</span>
              <span className="rounded-full bg-neutral-900 px-3 py-1 text-xs font-medium text-white dark:bg-white dark:text-neutral-900">
                {bpTag}
              </span>
            </div>
            <RangeSlider
              label="Systolic BP (mmHg)"
              name="bp_systolic"
              min={80}
              max={200}
              step={1}
              value={formData.bp_systolic}
              onChange={(val) => setFormData((prev) => ({ ...prev, bp_systolic: val }))}
              showValue
              theme={resolvedTheme}
            />
            <div className="mt-4">
              <RangeSlider
                label="Diastolic BP (mmHg)"
                name="bp_diastolic"
                min={50}
                max={120}
                step={1}
                value={formData.bp_diastolic}
                onChange={(val) => setFormData((prev) => ({ ...prev, bp_diastolic: val }))}
                showValue
                theme={resolvedTheme}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-border/70 bg-muted/35 p-4 sm:p-5">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-muted-foreground">Lipid Profile</span>
              <span className="text-xs font-medium text-foreground">
                {formData.cholesterol > 240 ? "High" : formData.cholesterol > 200 ? "Borderline" : "Desirable"}
              </span>
            </div>
            <RangeSlider
              label="Total Cholesterol (mg/dL)"
              name="cholesterol"
              min={100}
              max={400}
              step={1}
              value={formData.cholesterol}
              onChange={(val) => setFormData((prev) => ({ ...prev, cholesterol: val }))}
              showValue
              theme={resolvedTheme}
            />

            {/* Lifestyle Switches */}
            <div className="mt-5 grid grid-cols-1 gap-3 border-t border-border/60 pt-4 sm:grid-cols-2">
              <Switch
                name="smoking"
                label="Current Smoker"
                checked={formData.smoking}
                onChange={(checked) => setFormData((prev) => ({ ...prev, smoking: checked }))}
                size="sm"
                theme={resolvedTheme}
              />
              <Switch
                name="diabetes"
                label="Diabetes"
                checked={formData.diabetes}
                onChange={(checked) => setFormData((prev) => ({ ...prev, diabetes: checked }))}
                size="sm"
                theme={resolvedTheme}
              />
            </div>
          </div>
        </div>

        {/* Family History Checkboxes */}
        <div className="mt-6 rounded-2xl border border-border/70 bg-muted/25 p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-sm font-medium text-foreground">Family Medical History</h3>
            <span className="text-xs text-muted-foreground">
              {formData.family_history.length} selected
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {FAMILY_HISTORY_OPTIONS.map((item) => (
              <div
                key={item.id}
                className="flex items-center rounded-xl border border-border/50 bg-surface/60 px-3 py-2.5 transition-colors hover:bg-muted/60"
              >
                <Checkbox
                  name={`family_${item.id}`}
                  label={item.label}
                  size="sm"
                  shape="rounded"
                  checked={formData.family_history.includes(item.id)}
                  onChange={(checked) => handleFamilyHistoryChange(item.id, checked)}
                  theme={resolvedTheme}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Medications & Interaction Screener */}
        <div className="mt-6 rounded-2xl border border-border/70 bg-muted/25 p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-medium text-foreground">Current Medications (Drug Interaction Check)</h3>
              <p className="text-xs text-muted-foreground">
                Add 2+ medicines (e.g., Aspirin + Warfarin or Aspirin + Ibuprofen) to check clinically documented overlaps.
              </p>
            </div>
            <span className="text-xs font-medium text-muted-foreground">
              {formData.current_medications.length} active
            </span>
          </div>

          <Field invalid={medInvalid}>
            <FieldLabel className="sr-only">Add Medication</FieldLabel>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <GlassInput
                size="md"
                value={medicationInput}
                onValueChange={(val) => {
                  setMedicationInput(val)
                  if (val.trim()) setMedInvalid(false)
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault()
                    addMedication()
                  }
                }}
                start={<Pill className="size-4" />}
                placeholder="Type medication name (e.g., Aspirin, Warfarin, Metformin)"
                clearLabel="Clear medication input"
                className="w-full"
              />
              <GlassButton
                type="button"
                size="md"
                material="tinted"
                className="shrink-0 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                onClick={() => addMedication()}
                icon={<Plus />}
                iconPosition="start"
              >
                Add
              </GlassButton>
            </div>
            <div className="mt-2">
              <GlassInputError match={medInvalid}>
                Enter a medication name before adding.
              </GlassInputError>
            </div>
          </Field>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs text-muted-foreground">Quick add:</span>
            {QUICK_MEDS.map((med) => {
              const active = formData.current_medications.some((m) => m.toLowerCase() === med.toLowerCase())
              return (
                <button
                  key={med}
                  type="button"
                  onClick={() => (active ? removeMedication(med) : addMedication(med))}
                  className={`rounded-full border px-2.5 py-1 text-xs transition-colors ${
                    active
                      ? "border-foreground bg-foreground text-background"
                      : "border-border bg-surface text-muted-foreground hover:border-foreground/40 hover:text-foreground"
                  }`}
                >
                  {active ? `✓ ${med}` : `+ ${med}`}
                </button>
              )
            })}
          </div>

          {formData.current_medications.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2 border-t border-border/50 pt-3">
              {formData.current_medications.map((med) => (
                <span
                  key={med}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1 text-xs font-medium text-foreground shadow-xs"
                >
                  <Pill className="size-3 text-sky-500" />
                  {med}
                  <button
                    type="button"
                    aria-label={`Remove ${med}`}
                    onClick={() => removeMedication(med)}
                    className="rounded-full p-0.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>

        {errorMessage && (
          <div className="mt-5 flex items-center gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
            <AlertTriangle className="size-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Submit CTA using gooey GlassActionButton */}
        <div className="mt-6 flex flex-col items-stretch justify-between gap-4 border-t border-border/70 pt-6 sm:flex-row sm:items-center">
          <p className="text-xs text-muted-foreground">
            Educational risk stratification &amp; medication pair screener. Not a substitute for physician evaluation.
          </p>
          <GlassActionButton
            size="lg"
            material="tinted"
            className="shrink-0 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
            pendingLabel="Calculating Risk"
            successLabel="Report Ready"
            resetAfter={1800}
            onAction={handleAssess}
          >
            Calculate Health Risk
          </GlassActionButton>
        </div>
      </section>

      {/* Assessment Results */}
      {assessment && (
        <section className="space-y-6">
          {/* Live Glass Summary Banner */}
          <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-muted/40 p-6 sm:p-8">
            <ArchitecturalGrid cols={11} rows={4} className="opacity-65" />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-12 -right-8 size-48 rounded-full bg-linear-to-br from-sky-500/25 via-emerald-400/20 to-amber-400/20 blur-2xl"
            />
            <GlassCard live className="w-full p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-widest text-muted-foreground">
                    <Activity className="size-3.5" />
                    Risk Stratification Result
                  </div>
                  <div className="mt-2 flex items-baseline gap-3">
                    <span className="font-serif text-4xl font-normal tracking-tight text-foreground sm:text-5xl">
                      {assessment.total_risk_score}
                    </span>
                    <span className="text-sm text-muted-foreground">/ 100 composite score</span>
                  </div>
                </div>
                <span
                  className={`inline-flex items-center rounded-full border px-4 py-1.5 text-sm font-medium ${getRiskBadgeClasses(
                    assessment.risk_level,
                  )}`}
                >
                  {assessment.risk_level} Risk
                </span>
              </div>

              <div className="mt-5">
                <Progress value={Math.min(100, assessment.total_risk_score)} className="h-3" />
              </div>
            </GlassCard>
          </div>

          {/* Drug Interactions Card */}
          <div className="rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pill className="size-5 text-foreground" />
                <h3 className="font-serif text-xl text-foreground">Medication Interaction Screen</h3>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground tabular-nums">
                  {drugInteractions.length} flagged
                </span>
                <span
                  className={`inline-flex h-[22px] items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold ${
                    drugInteractions.length > 0
                      ? "bg-amber-500 text-neutral-950"
                      : "bg-emerald-600 text-white"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`size-1.5 rounded-full ${
                      drugInteractions.length > 0 ? "bg-amber-950" : "bg-emerald-200"
                    }`}
                  />
                  {drugInteractions.length > 0 ? "Alert" : "Clear"}
                </span>
              </div>
            </div>

            {drugInteractions.length > 0 ? (
              <div className="space-y-3">
                {drugInteractions.map((item, idx) => (
                  <div
                    key={`${item.drug1}-${item.drug2}-${idx}`}
                    className={`rounded-2xl border p-4 ${
                      item.severity === "High"
                        ? "border-rose-500/40 bg-rose-500/10"
                        : "border-amber-500/40 bg-amber-500/10"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium capitalize text-foreground">
                        {item.drug1} + {item.drug2}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          item.severity === "High"
                            ? "bg-rose-500 text-white"
                            : "bg-amber-500 text-neutral-950"
                        }`}
                      >
                        {item.severity} Severity · {item.interaction_type}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-foreground/85">{item.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/25 bg-emerald-500/8 p-4 text-sm text-foreground">
                <ShieldCheck className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                <p>
                  {formData.current_medications.length >= 2
                    ? "No major pairwise interactions matched in our built-in rule set for your entered medications. Always verify with a licensed pharmacist."
                    : "Add at least two current medications above to screen for pairwise drug interactions."}
                </p>
              </div>
            )}
          </div>

          {/* Factor Breakdown + Personalized Recommendations */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md">
              <h3 className="mb-4 font-serif text-xl text-foreground">Risk Factors Breakdown</h3>
              <div className="space-y-3">
                {Object.entries(assessment.risk_factors).map(([factor, score]) => (
                  <div key={factor} className="rounded-2xl border border-border/60 bg-muted/35 p-3.5">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <span className="font-medium text-foreground">{formatFactorLabel(factor)}</span>
                      <span className="font-mono text-xs font-semibold text-foreground">{score}%</span>
                    </div>
                    <Progress value={Math.min(100, Number(score))} className="h-2" />
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md">
              <div>
                <h3 className="mb-4 font-serif text-xl text-foreground">Personalized Recommendations</h3>
                <ul className="space-y-3">
                  {assessment.recommendations.map((rec, index) => (
                    <li key={index} className="flex items-start gap-3 text-sm text-foreground/90">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-500" />
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 flex flex-wrap gap-3 border-t border-border/70 pt-5">
                <GlassButton
                  asChild
                  pull={false}
                  size="sm"
                  material="tinted"
                  className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  icon={<Stethoscope />}
                  iconPosition="start"
                >
                  <Link href="/doctors">Book Preventive Consult</Link>
                </GlassButton>
                <GlassButton
                  asChild
                  pull={false}
                  size="sm"
                  material="tinted"
                  className="bg-muted text-foreground"
                >
                  <Link href="/symptoms?tab=chat">Discuss with Dr. AI</Link>
                </GlassButton>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}

"use client"

import React, { Suspense, useEffect, useRef, useState } from "react"
import { useSearchParams } from "next/navigation"
import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle,
  Loader2,
  Pill,
  RotateCw,
  Search,
  ShoppingCart,
  Star,
  Upload,
} from "lucide-react"
import {
  GlassActionButton,
  GlassButton,
  GlassCard,
  GlassTabs,
} from "@/components/liquid-glass"
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input"
import { GlassSelect } from "@/components/liquid-glass/glass-select"
import { toast } from "@/components/liquid-glass/glass-toast"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import { Navbar } from "@/components/navbar"
import { SiteFooter } from "@/components/site-footer"
import { ArchitecturalGrid } from "@/components/architectural-grid"
import { LiveCameraScanner } from "@/components/live-camera-scanner"
import { PharmacyLinks } from "@/components/pharmacy-links"
import {
  getMedicineSuggestions,
  getMedicinesByCategory,
  searchMedicinesAsync,
  type Medicine,
} from "@/lib/medicine-database"
import {
  loadFileToCanvas,
  rotateCanvas,
  scanMedicineFromCanvas,
  type ScoredMedicineMatch,
} from "@/lib/medicine-scanner"
import { queryMedicinesFromSupabase } from "@/lib/supabase/database"

const CATEGORY_OPTIONS = [
  { value: "all", label: "All Categories" },
  { value: "Analgesic", label: "Analgesic (Pain / Fever)" },
  { value: "NSAID", label: "NSAID (Anti-inflammatory)" },
  { value: "Antacid", label: "Antacid & Gastric" },
  { value: "PPI", label: "PPI (Acid Control)" },
  { value: "Gastrointestinal", label: "Gastrointestinal & Liver" },
  { value: "Antibiotic", label: "Antibiotic" },
  { value: "Antihistamine", label: "Allergy & Antihistamine" },
  { value: "Cold/Cough", label: "Cold & Cough" },
  { value: "Anti-asthmatic", label: "Asthma & Inhalers" },
  { value: "Antidiabetic", label: "Diabetes Care" },
  { value: "Antihypertensive", label: "Blood Pressure" },
  { value: "Cardiovascular", label: "Heart & Cholesterol" },
  { value: "Hormonal/Thyroid", label: "Thyroid & Hormones" },
  { value: "Vitamins/Supplements", label: "Vitamins & Supplements" },
  { value: "Dermatological", label: "Skin & Antifungal" },
  { value: "Ophthalmological", label: "Eye & Ear Drops" },
  { value: "Urological", label: "Urology & Kidney Care" },
]

export default function MedicinesPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-background">
          <Navbar />
          <div className="mx-auto max-w-4xl px-4 py-20 text-center text-muted-foreground">Loading medicine database...</div>
        </div>
      }
    >
      <MedicinesPageContent />
    </Suspense>
  )
}

function MedicinesPageContent() {
  const searchParams = useSearchParams()
  const [searchQuery, setSearchQuery] = useState("")
  const [category, setCategory] = useState<string | null>("all")
  const [searchResults, setSearchResults] = useState<Medicine[]>([])
  const [selectedMedicine, setSelectedMedicine] = useState<Medicine | null>(null)
  const [activeTab, setActiveTab] = useState<"search" | "camera" | "upload">("search")
  const [showLiveScanner, setShowLiveScanner] = useState(false)
  const [isSearching, setIsSearching] = useState(false)
  const [inputInvalid, setInputInvalid] = useState(false)
  const [suggestions, setSuggestions] = useState<string[]>([])
  const [uploadMessage, setUploadMessage] = useState<string | null>(null)
  const [uploadStatus, setUploadStatus] = useState<"idle" | "processing" | "success" | "error">("idle")
  const [uploadProgress, setUploadProgress] = useState(0)
  const [uploadPreviewUrl, setUploadPreviewUrl] = useState<string | null>(null)
  const [uploadOcrText, setUploadOcrText] = useState<string>("")
  const [uploadCandidates, setUploadCandidates] = useState<ScoredMedicineMatch[]>([])
  const [uploadExtractedTerms, setUploadExtractedTerms] = useState<string[]>([])
  const suggestionsRef = useRef<HTMLDivElement>(null)
  const uploadCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const uploadFileNameRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    return () => {
      if (uploadPreviewUrl && uploadPreviewUrl.startsWith("blob:")) {
        URL.revokeObjectURL(uploadPreviewUrl)
      }
    }
  }, [uploadPreviewUrl])

  const runSearch = React.useCallback(async (q: string, activeCategory: string | null) => {
    if (!q.trim()) {
      if (activeCategory && activeCategory !== "all") {
        const sbCat = await queryMedicinesFromSupabase("", activeCategory)
        const catResults = sbCat && sbCat.length > 0 ? sbCat : getMedicinesByCategory(activeCategory)
        setSearchResults(catResults)
        setSelectedMedicine(catResults[0] || null)
        setInputInvalid(false)
        return
      }
      setInputInvalid(true)
      toast.warning("Enter a medicine name or select a category")
      throw new Error("Enter a medicine name or select a category")
    }

    setInputInvalid(false)
    setIsSearching(true)
    try {
      const sbMatches = await queryMedicinesFromSupabase(q, activeCategory || "all")
      let results = sbMatches && sbMatches.length > 0 ? sbMatches : await searchMedicinesAsync(q)
      if (activeCategory && activeCategory !== "all") {
        const filtered = results.filter((m) => m.category.toLowerCase() === activeCategory.toLowerCase())
        if (filtered.length > 0) results = filtered
      }
      setSearchResults(results)
      setSelectedMedicine(results[0] || null)
      if (results.length > 0) {
        toast.success(`Found ${results.length} match${results.length === 1 ? "" : "es"}`, {
          description: results[0].name,
        })
      } else {
        toast.info("No medicine found", { description: `Try checking the spelling of "${q}"` })
      }
    } catch (err) {
      console.error("Search error:", err)
      setSearchResults([])
      setSelectedMedicine(null)
    } finally {
      setIsSearching(false)
    }
  }, [])

  const handleSearch = (overrideQuery?: string) => {
    const q = typeof overrideQuery === "string" ? overrideQuery : searchQuery
    return runSearch(q, category)
  }

  useEffect(() => {
    const tabParam = searchParams.get("tab")
    if (tabParam === "camera" || tabParam === "upload" || tabParam === "search") {
      setActiveTab(tabParam)
    }
    const q = searchParams.get("q")
    if (q) {
      setSearchQuery(q)
      void runSearch(q, "all")
    }
  }, [searchParams, runSearch])

  useEffect(() => {
    function onDocClick(e: MouseEvent) {
      if (suggestionsRef.current && !suggestionsRef.current.contains(e.target as Node)) {
        setSuggestions([])
      }
    }
    document.addEventListener("click", onDocClick)
    return () => document.removeEventListener("click", onDocClick)
  }, [])

  const onChangeQuery = (val: string) => {
    setSearchQuery(val)
    if (val.trim()) {
      setInputInvalid(false)
      setSuggestions(getMedicineSuggestions(val))
    } else {
      setSuggestions([])
    }
  }

  const pickSuggestion = (s: string) => {
    setSearchQuery(s)
    setSuggestions([])
    setTimeout(() => handleSearch(s), 40)
  }

  const handleCategoryChange = (next: string | null) => {
    setCategory(next)
    if (next && next !== "all" && !searchQuery.trim()) {
      const matches = getMedicinesByCategory(next).slice(0, 15)
      setSearchResults(matches)
      setSelectedMedicine(matches[0] || null)
    }
  }

  const extractUploadLabelTerms = (text: string): string[] => {
    const ignored = new Set([
      "tablet", "tablets", "capsule", "capsules", "syrup", "suspension",
      "each", "contains", "film", "coated", "uncoated", "keep", "store",
      "reach", "children", "schedule", "warning", "caution", "india",
      "pharma", "pharmaceuticals", "batch", "expiry", "price", "incl",
      "taxes", "oral", "strip", "pack", "dose", "dosage", "physician",
      "medical", "medicine", "licensed", "registered",
    ])
    const rawTokens = text
      .replace(/[^a-zA-Z0-9\s-]/g, " ")
      .split(/\s+/)
      .map((t) => t.trim())
      .filter((t) => /^[a-zA-Z][a-zA-Z0-9-]{3,}$/.test(t) && !ignored.has(t.toLowerCase()))

    const seen = new Set<string>()
    const unique: string[] = []
    for (const token of rawTokens) {
      const lower = token.toLowerCase()
      if (!seen.has(lower)) {
        seen.add(lower)
        unique.push(token)
        if (unique.length >= 8) break
      }
    }
    return unique
  }

  const runUploadCanvasScan = async (canvas: HTMLCanvasElement, hintName?: string) => {
    uploadCanvasRef.current = canvas
    setUploadPreviewUrl(canvas.toDataURL("image/jpeg", 0.9))
    setUploadOcrText("")
    setUploadCandidates([])
    setUploadExtractedTerms([])
    setIsSearching(true)
    setUploadStatus("processing")
    setUploadProgress(10)
    setUploadMessage("Scanning barcodes, QR & multi-orientation OCR...")

    try {
      const result = await scanMedicineFromCanvas(canvas, {
        fileNameHint: hintName,
        onProgress: (pct, msg) => {
          setUploadProgress(pct)
          setUploadMessage(msg)
        },
      })

      const extractedText = result.ocrText || ""
      setUploadOcrText(extractedText)
      setUploadCandidates(result.candidates)
      setUploadExtractedTerms(extractUploadLabelTerms(extractedText))
      setUploadProgress(100)

      if (result.best) {
        const best = result.best
        const rankedMedicines = result.candidates.map((c) => c.medicine)
        setSearchQuery(best.medicine.name)
        setSearchResults(rankedMedicines)
        setSelectedMedicine(best.medicine)
        setActiveTab("search")
        setUploadStatus("success")
        setUploadMessage(
          `Recognized ${best.medicine.name} (${best.medicine.strength}) • ${best.confidence}% match via ${result.matchedVia || best.medicine.genericName}`,
        )
        toast.success(`Recognized ${best.medicine.name}`, {
          description: `${best.confidence}% confidence (${best.medicine.brand})`,
        })
        return
      }

      setUploadStatus("error")
      const detectedPreview = extractedText
        ? `Extracted text: "${extractedText.substring(0, 90)}" — `
        : ""
      setUploadMessage(
        `${detectedPreview}Could not match a medicine confidently from this image. Try Rotate 90°, click an extracted keyword below, or search manually.`,
      )
      toast.error("No confident medicine match from image")
    } catch (error) {
      console.error(error)
      setUploadStatus("error")
      setUploadProgress(100)
      setUploadMessage("Error processing image. Please try another photo or search manually.")
    } finally {
      setIsSearching(false)
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (!file) return

    uploadFileNameRef.current = file.name
    setUploadPreviewUrl(URL.createObjectURL(file))
    setUploadOcrText("")
    setUploadCandidates([])
    setUploadExtractedTerms([])
    setIsSearching(true)
    setUploadStatus("processing")
    setUploadProgress(6)
    setUploadMessage("Decoding image & preparing high-contrast frames...")

    try {
      const canvas = await loadFileToCanvas(file)
      await runUploadCanvasScan(canvas, file.name)
    } catch (error) {
      console.error(error)
      setUploadStatus("error")
      setUploadProgress(100)
      setUploadMessage("Could not decode this image file. Try JPG or PNG photo.")
      setIsSearching(false)
    }
  }

  const handleRotateUploadImage = async () => {
    if (!uploadCanvasRef.current || isSearching) return
    const rotated = rotateCanvas(uploadCanvasRef.current, 90)
    await runUploadCanvasScan(rotated, uploadFileNameRef.current)
  }

  return (
    <div className="min-h-screen bg-transparent text-foreground">
      <Navbar />

      <main className="mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] border-x border-rail px-3.5 py-8 sm:w-[calc(100%-3rem)] sm:px-8 sm:py-12">
        {/* Header */}
        <header className="mx-auto max-w-3xl text-center">
          <div className="mb-4 inline-flex items-center gap-2">
            <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 text-xs font-semibold text-white">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-200" />
              500+
            </span>
            <span className="text-xs font-medium text-muted-foreground">Indian Medicines + Live OCR</span>
          </div>
          <h1 className="font-serif text-3xl tracking-tight text-foreground sm:text-5xl">
            Medicine Database & OCR
          </h1>
          <p className="mt-3 text-base text-muted-foreground sm:text-lg">
            Compare dosage, uses, side effects, precautions, and pharmacy prices — or scan medicine packaging directly with your camera.
          </p>
        </header>

        {/* Safety Advisory */}
        <div className="mx-auto mt-6 max-w-4xl rounded-3xl border border-amber-500/20 bg-[#fbe1d1]/70 p-5 text-[#5d2a1a] dark:bg-amber-950/35 dark:text-amber-200">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 size-5 shrink-0" />
            <div>
              <p className="font-semibold">Important Medicine Safety Information</p>
              <p className="mt-1 text-sm opacity-90">
                Always verify dosage and expiry dates with a licensed physician or pharmacist before taking any medication.
              </p>
            </div>
          </div>
        </div>

        {/* Travelling GlassTabs */}
        <div className="mt-8 max-w-full overflow-x-auto pb-2">
          <div className="mx-auto w-max">
            <GlassTabs
              aria-label="Medicine lookup mode"
              size="lg"
              value={activeTab}
              onValueChange={setActiveTab}
              options={[
                { value: "search", label: "By Name", icon: <Search /> },
                { value: "camera", label: "Camera Scan", icon: <Camera /> },
                { value: "upload", label: "Upload Image", icon: <Upload /> },
              ]}
            />
          </div>
        </div>

        {/* TAB 1: SEARCH */}
        {activeTab === "search" && (
          <section className="mx-auto mt-8 max-w-5xl space-y-8">
            <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md sm:p-8">
              <ArchitecturalGrid cols={13} rows={5} className="opacity-50" />

              {uploadMessage && (
                <div
                  className={`mb-5 space-y-2 rounded-2xl border p-3.5 text-sm ${
                    uploadStatus === "success"
                      ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {uploadStatus === "success" ? (
                      <CheckCircle className="mt-0.5 size-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    )}
                    <span>{uploadMessage}</span>
                  </div>
                  {uploadOcrText && (
                    <details className="pl-6 text-xs opacity-85">
                      <summary className="cursor-pointer font-medium hover:underline">
                        View extracted label text
                      </summary>
                      <pre className="mt-1.5 max-h-24 overflow-auto whitespace-pre-wrap rounded-xl bg-black/5 p-2 font-mono text-[11px] dark:bg-white/5">
                        {uploadOcrText}
                      </pre>
                    </details>
                  )}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-start" ref={suggestionsRef}>
                <div className="relative min-w-0">
                  <Field invalid={inputInvalid} className="relative">
                    <FieldLabel className="mb-2 block text-sm font-medium text-foreground">
                      Medicine Name, Brand, or Condition
                    </FieldLabel>
                    <GlassInput
                      size="lg"
                      value={searchQuery}
                      onValueChange={onChangeQuery}
                      start={<Search className="size-4" />}
                      placeholder="e.g., Paracetamol, Crocin, Dolo 650, Pan-D..."
                      clearLabel="Clear medicine search"
                      className="w-full"
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          setSuggestions([])
                          handleSearch().catch(() => {})
                        }
                      }}
                    />
                    <div className="mt-2">
                      <GlassInputError match={inputInvalid}>
                        Type a medicine name or select a category.
                      </GlassInputError>
                    </div>
                  </Field>

                  {suggestions.length > 0 && (
                    <div className="absolute z-30 mt-2 w-full overflow-hidden rounded-2xl border border-border bg-popover/95 shadow-lg backdrop-blur-xl">
                      {suggestions.map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => pickSuggestion(s)}
                          className="block w-full px-4 py-2.5 text-left text-sm text-foreground transition-colors hover:bg-muted"
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <GlassSelect
                  label="Category"
                  options={CATEGORY_OPTIONS}
                  value={category}
                  onValueChange={handleCategoryChange}
                  className="w-full"
                />

                <div className="flex items-end md:pt-7">
                  <GlassActionButton
                    size="lg"
                    material="tinted"
                    className="w-full bg-neutral-900 text-white md:w-auto dark:bg-white dark:text-neutral-900"
                    pendingLabel="Searching"
                    successLabel="Done"
                    errorLabel="Enter name"
                    resetAfter={1200}
                    onAction={() => handleSearch()}
                  >
                    Search
                  </GlassActionButton>
                </div>
              </div>

              {/* Popular Searches */}
              <div className="mt-6">
                <p className="mb-2.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Popular Searches
                </p>
                <div className="flex flex-wrap gap-2">
                  {[
                    "Paracetamol",
                    "Crocin",
                    "Dolo 650",
                    "Pan-D",
                    "Ibuprofen",
                    "Azithromycin",
                    "Cetirizine",
                    "Metformin",
                    "Vitamin D3",
                  ].map((med) => (
                    <GlassButton key={med} size="sm" onClick={() => pickSuggestion(med)}>
                      {med}
                    </GlassButton>
                  ))}
                </div>
              </div>
            </div>

            {/* Selected Medicine Details inside GlassCard */}
            {searchResults.length > 0 && selectedMedicine && (
              <div className="space-y-6">
                <div
                  className="relative isolate overflow-hidden rounded-[32px] p-5 sm:p-8"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(16,185,129,0.22) 0%, rgba(14,165,233,0.18) 55%, rgba(251,113,133,0.16) 100%)",
                  }}
                >
                  <GlassCard className="p-6 sm:p-8">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2.5">
                          <h2 className="font-serif text-3xl tracking-tight">{selectedMedicine.name}</h2>
                          <span
                            className={`inline-flex h-[22px] items-center gap-1.5 rounded-full px-2.5 text-xs font-semibold text-white ${
                              selectedMedicine.prescriptionRequired ? "bg-amber-600" : "bg-emerald-600"
                            }`}
                          >
                            <span
                              aria-hidden="true"
                              className={`size-1.5 rounded-full ${
                                selectedMedicine.prescriptionRequired ? "bg-amber-200" : "bg-emerald-200"
                              }`}
                            />
                            {selectedMedicine.prescriptionRequired ? "Rx" : "OTC"}
                          </span>
                        </div>
                        <p className="mt-1 text-base opacity-75">{selectedMedicine.genericName}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-2xl font-semibold tabular-nums">₹{selectedMedicine.price}</p>
                        <div className="mt-1 flex items-center justify-end gap-1 text-xs opacity-75">
                          <Star className="size-3.5 fill-amber-400 text-amber-400" />
                          <span>4.5 • {selectedMedicine.availability}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-6 grid gap-6 md:grid-cols-2">
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 rounded-2xl bg-current/5 p-4 text-sm">
                          <div>
                            <p className="text-xs opacity-60">Brand</p>
                            <p className="font-medium">{selectedMedicine.brand}</p>
                          </div>
                          <div>
                            <p className="text-xs opacity-60">Strength</p>
                            <p className="font-medium">{selectedMedicine.strength}</p>
                          </div>
                          <div>
                            <p className="text-xs opacity-60">Form</p>
                            <p className="font-medium">{selectedMedicine.form}</p>
                          </div>
                          <div>
                            <p className="text-xs opacity-60">Manufacturer</p>
                            <p className="font-medium">{selectedMedicine.manufacturer}</p>
                          </div>
                        </div>

                        <div>
                          <h3 className="text-sm font-semibold">Uses & Indications</h3>
                          <p className="mt-1 text-sm opacity-80">{selectedMedicine.description}</p>
                          <div className="mt-2.5 flex flex-wrap gap-1.5">
                            {selectedMedicine.uses.map((u, i) => (
                              <span
                                key={i}
                                className="rounded-full bg-current/10 px-3 py-1 text-xs font-medium"
                              >
                                {u}
                              </span>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4 text-sm">
                        <div>
                          <h3 className="font-semibold">Dosage</h3>
                          <p className="mt-1 opacity-80">{selectedMedicine.dosage}</p>
                        </div>
                        <div>
                          <h3 className="font-semibold">Side Effects</h3>
                          <ul className="mt-1 space-y-1 opacity-80">
                            {selectedMedicine.sideEffects.map((ef, i) => (
                              <li key={i}>• {ef}</li>
                            ))}
                          </ul>
                        </div>
                        <div>
                          <h3 className="font-semibold">Precautions</h3>
                          <ul className="mt-1 space-y-1 opacity-80">
                            {selectedMedicine.precautions.map((p, i) => (
                              <li key={i}>• {p}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    </div>
                  </GlassCard>
                </div>

                {/* Multiple results selector */}
                {searchResults.length > 1 && (
                  <div className="rounded-3xl border border-border bg-surface/85 p-5">
                    <p className="mb-3 text-sm font-semibold text-foreground">
                      Other Matching Medicines ({searchResults.length - 1} more)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {searchResults.map((med) => (
                        <GlassButton
                          key={med.id}
                          size="sm"
                          material={med.id === selectedMedicine.id ? "tinted" : "clear"}
                          className={
                            med.id === selectedMedicine.id
                              ? "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                              : ""
                          }
                          onClick={() => setSelectedMedicine(med)}
                        >
                          {med.name} ({med.brand})
                        </GlassButton>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pharmacy Links */}
                <div className="rounded-3xl border border-border bg-surface/90 p-6">
                  <div className="mb-4 flex items-center gap-2">
                    <ShoppingCart className="size-5 text-foreground" />
                    <div>
                      <h3 className="font-serif text-xl text-foreground">Buy {selectedMedicine.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        Compare availability across trusted Indian pharmacies & quick-commerce
                      </p>
                    </div>
                  </div>
                  <PharmacyLinks
                    medicineName={selectedMedicine.name}
                    genericName={selectedMedicine.genericName}
                  />
                </div>
              </div>
            )}

            {searchQuery && searchResults.length === 0 && !isSearching && (
              <div className="rounded-3xl border border-border bg-surface/85 p-10 text-center">
                <Pill className="mx-auto mb-3 size-12 text-muted-foreground" />
                <h3 className="font-serif text-xl text-foreground">No Medicines Found</h3>
                <p className="mt-1 text-sm text-muted-foreground">
                  We couldn&apos;t find &ldquo;{searchQuery}&rdquo;. Try a generic name or scan the packaging.
                </p>
              </div>
            )}
          </section>
        )}

        {/* TAB 2: CAMERA SCAN */}
        {activeTab === "camera" && (
          <section className="mx-auto mt-8 max-w-2xl">
            <div className="relative isolate overflow-hidden rounded-3xl border border-border bg-surface/85 p-8 text-center shadow-sm backdrop-blur-md">
              <ArchitecturalGrid cols={11} rows={5} className="opacity-50" />
              <Camera className="mx-auto mb-4 size-12 text-foreground" />
              <h2 className="font-serif text-2xl text-foreground">Live Camera Label Scanner</h2>
              <p className="mx-auto mt-2 max-w-md text-sm text-muted-foreground">
                Point your rear camera at a medicine strip or bottle. Tesseract.js OCR extracts text in real time and looks up dosage & substitutes.
              </p>
              <div className="mt-6 flex justify-center">
                <GlassButton
                  size="lg"
                  material="tinted"
                  className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  onClick={() => setShowLiveScanner(true)}
                  icon={<Activity />}
                  iconPosition="start"
                >
                  Start Live Scanner
                </GlassButton>
              </div>
              <p className="mt-4 text-xs text-muted-foreground">
                Requires camera permission • Runs OCR locally in your browser
              </p>
            </div>
          </section>
        )}

        {/* TAB 3: UPLOAD IMAGE */}
        {activeTab === "upload" && (
          <section className="mx-auto mt-8 max-w-2xl">
            <div className="rounded-3xl border border-border bg-surface/85 p-6 shadow-sm backdrop-blur-md sm:p-8 space-y-5">
              <div>
                <h2 className="font-serif text-2xl text-foreground">Upload Medicine Photo</h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upload a photo of a blister strip, bottle label, or barcode — multi-pass anti-glare OCR &amp; barcode decoding extract the exact medicine and strength.
                </p>
              </div>

              {uploadPreviewUrl && (
                <div className="space-y-2.5">
                  <div className="overflow-hidden rounded-2xl border border-border bg-black">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={uploadPreviewUrl}
                      alt="Uploaded medicine packaging preview"
                      className="max-h-56 w-full object-contain"
                    />
                  </div>
                  {uploadCanvasRef.current && (
                    <div className="flex justify-end">
                      <GlassButton
                        size="sm"
                        material="clear"
                        onClick={handleRotateUploadImage}
                        disabled={uploadStatus === "processing"}
                        icon={<RotateCw className="size-3.5" />}
                        iconPosition="start"
                      >
                        Rotate 90° &amp; Re-Scan
                      </GlassButton>
                    </div>
                  )}
                </div>
              )}

              {uploadStatus === "processing" && (
                <div className="space-y-2 rounded-2xl border border-border bg-muted/40 p-4">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-sky-500 transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <p className="flex items-center gap-2 text-xs font-medium text-sky-600 dark:text-sky-400">
                    <Loader2 className="size-3.5 animate-spin" />
                    {uploadMessage}
                  </p>
                </div>
              )}

              {uploadStatus === "error" && uploadMessage && (
                <div className="space-y-3 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-4 text-sm text-amber-900 dark:text-amber-200">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                    <span>{uploadMessage}</span>
                  </div>
                  {uploadCandidates.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold">Possible close matches — click to view:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {uploadCandidates.map((cand) => (
                          <GlassButton
                            key={cand.medicine.id}
                            size="sm"
                            material="clear"
                            onClick={() => {
                              setSearchQuery(cand.medicine.name)
                              setSearchResults(uploadCandidates.map((c) => c.medicine))
                              setSelectedMedicine(cand.medicine)
                              setActiveTab("search")
                            }}
                          >
                            {cand.medicine.name} ({cand.confidence}%)
                          </GlassButton>
                        ))}
                      </div>
                    </div>
                  )}
                  {uploadExtractedTerms.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold">Click a detected label word to search:</p>
                      <div className="flex flex-wrap gap-1.5">
                        {uploadExtractedTerms.map((term) => (
                          <GlassButton
                            key={term}
                            size="sm"
                            material="clear"
                            onClick={() => {
                              setActiveTab("search")
                              pickSuggestion(term)
                            }}
                          >
                            {term}
                          </GlassButton>
                        ))}
                      </div>
                    </div>
                  )}
                  {uploadOcrText && (
                    <pre className="max-h-24 overflow-auto whitespace-pre-wrap rounded-xl bg-black/5 p-2 font-mono text-[11px] dark:bg-white/5">
                      {uploadOcrText}
                    </pre>
                  )}
                </div>
              )}

              <div className="rounded-2xl border-2 border-dashed border-border p-8 text-center">
                <Upload className="mx-auto mb-3 size-12 text-muted-foreground" />
                <p className="mb-4 text-sm text-muted-foreground">
                  JPG, PNG, or HEIC label image up to 10MB
                </p>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="medicine-upload-input"
                />
                <GlassButton
                  asChild
                  size="lg"
                  material="tinted"
                  className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                >
                  <label htmlFor="medicine-upload-input" className="cursor-pointer">
                    {uploadStatus === "processing" ? "Processing OCR..." : "Choose Image"}
                  </label>
                </GlassButton>
              </div>
            </div>
          </section>
        )}

        {showLiveScanner && (
          <LiveCameraScanner
            onMedicineFound={(m) => {
              setSearchQuery(m.name)
              setSelectedMedicine(m)
              setSearchResults(m ? [m] : [])
              setShowLiveScanner(false)
              setActiveTab("search")
              toast.success(`Scanned ${m.name}`)
            }}
            onClose={() => setShowLiveScanner(false)}
            autoStart
          />
        )}
      </main>

      <SiteFooter />
    </div>
  )
}

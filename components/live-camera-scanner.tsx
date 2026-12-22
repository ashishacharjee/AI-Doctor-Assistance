"use client"

import { useState, useRef, useEffect, useCallback } from "react"
import { Field, FieldLabel } from "@ui-sdk/react/field"
import {
  GlassButton,
  GlassButtonGroup,
  GlassButtonGroupItem,
  GlassCard,
  GlassTabs,
} from "@/components/liquid-glass"
import { GlassInput, GlassInputError } from "@/components/liquid-glass/glass-input"
import { toast } from "@/components/liquid-glass/glass-toast"
import {
  AlertTriangle,
  BarChart3,
  CameraIcon,
  CheckCircle2,
  FlipHorizontal,
  Loader2,
  QrCode,
  RotateCcw,
  Scan,
  Search,
  X,
} from "lucide-react"
import {
  searchMedicineByBarcode,
  searchMedicines,
  searchMedicinesAsync,
  searchMedicinesFuzzy,
  type Medicine,
} from "@/lib/medicine-database"

interface LiveCameraScannerProps {
  onMedicineFound: (medicine: Medicine) => void
  onClose: () => void
  autoStart?: boolean
}

interface DetectedBarcode {
  rawValue?: string
  format?: string
}

interface BarcodeDetectorInstance {
  detect: (source: ImageBitmapSource) => Promise<DetectedBarcode[]>
}

interface BarcodeDetectorConstructor {
  new (options?: { formats?: string[] }): BarcodeDetectorInstance
  getSupportedFormats?: () => Promise<string[]>
}

const LINEAR_BARCODE_FORMATS = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "itf",
  "codabar",
]

function getBarcodeDetectorCtor(): BarcodeDetectorConstructor | null {
  if (typeof window === "undefined") return null
  const ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorConstructor }).BarcodeDetector
  return typeof ctor === "function" ? ctor : null
}

/**
 * Attempt to find a medicine from raw OCR or decoded QR text.
 */
function matchMedicineFromText(text: string): { medicine: Medicine | null; term: string } {
  if (!text || text.length < 2) return { medicine: null, term: "" }

  const cleaned = text
    .replace(/[^a-zA-Z0-9\s\-+]/g, " ")
    .replace(/\s+/g, " ")
    .trim()

  if (!cleaned) return { medicine: null, term: "" }

  let results = searchMedicines(cleaned)
  if (results.length > 0) return { medicine: results[0], term: cleaned }

  const lines = text
    .split(/\r?\n/)
    .map((l) => l.replace(/[^a-zA-Z0-9\s\-+]/g, " ").replace(/\s+/g, " ").trim())
    .filter((l) => l.length >= 3)

  for (const line of lines) {
    results = searchMedicines(line)
    if (results.length > 0) return { medicine: results[0], term: line }
  }

  const ignoreWords = new Set([
    "tablet", "tablets", "capsule", "capsules", "mg", "ml", "strip", "pack",
    "each", "for", "the", "and", "with", "oral", "use", "only", "not",
    "take", "before", "after", "food", "water", "day", "daily", "times",
  ])
  const words = cleaned
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !ignoreWords.has(w.toLowerCase()))
    .sort((a, b) => b.length - a.length)

  for (const word of words) {
    results = searchMedicines(word)
    if (results.length > 0) return { medicine: results[0], term: word }
  }

  for (const word of words.slice(0, 5)) {
    results = searchMedicinesFuzzy(word)
    if (results.length > 0) return { medicine: results[0], term: word }
  }

  return { medicine: null, term: cleaned.substring(0, 40) }
}

function extractCandidatesFromCode(rawValue: string): string[] {
  const trimmed = rawValue.trim()
  if (!trimmed) return []
  const candidates: string[] = [trimmed]

  // Check if QR payload is a URL containing a medicine query/code
  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed)
      for (const key of ["q", "medicine", "name", "drug", "barcode", "code"]) {
        const param = url.searchParams.get(key)
        if (param?.trim()) candidates.unshift(param.trim())
      }
    } catch {
      // Ignore invalid URL syntax
    }
  }

  // Check if QR payload is JSON containing medicine identifiers
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      for (const key of ["barcode", "gtin", "code", "name", "medicine", "genericName"]) {
        const val = parsed[key]
        if (typeof val === "string" && val.trim()) candidates.unshift(val.trim())
      }
    } catch {
      // Ignore malformed JSON
    }
  }

  const digits = trimmed.replace(/\D/g, "")
  if (digits.length >= 8) candidates.push(digits)

  return Array.from(new Set(candidates))
}

async function resolveCodeToMedicine(rawValue: string): Promise<{ medicine: Medicine | null; matchedVia: string }> {
  const candidates = extractCandidatesFromCode(rawValue)

  for (const candidate of candidates) {
    const byBarcode = searchMedicineByBarcode(candidate)
    if (byBarcode) return { medicine: byBarcode, matchedVia: `barcode ${candidate}` }
  }

  for (const candidate of candidates) {
    const textMatch = matchMedicineFromText(candidate)
    if (textMatch.medicine) return { medicine: textMatch.medicine, matchedVia: `"${textMatch.term}"` }
  }

  for (const candidate of candidates.slice(0, 2)) {
    const asyncMatches = await searchMedicinesAsync(candidate)
    if (asyncMatches.length > 0) return { medicine: asyncMatches[0], matchedVia: `OpenFDA ("${candidate}")` }
  }

  return { medicine: null, matchedVia: "" }
}

export function LiveCameraScanner({ onMedicineFound, onClose, autoStart = false }: LiveCameraScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [scanMode, setScanMode] = useState<"text" | "barcode" | "qr">("text")
  const [error, setError] = useState<string | null>(null)
  const [lastScanResult, setLastScanResult] = useState<string | null>(null)
  const [lastScanKind, setLastScanKind] = useState<"info" | "success" | "warn">("info")
  const [isProcessing, setIsProcessing] = useState(false)
  const [autoCapture, setAutoCapture] = useState<boolean>(autoStart)
  const [isPortrait, setIsPortrait] = useState<boolean>(false)
  const [mirror, setMirror] = useState<boolean>(false)
  const [foundMedicine, setFoundMedicine] = useState<Medicine | null>(null)
  const [ocrReady, setOcrReady] = useState(false)
  const [scanCount, setScanCount] = useState(0)

  const [barcodeSupported, setBarcodeSupported] = useState<boolean | null>(null)
  const [supportedFormats, setSupportedFormats] = useState<string[]>([])
  const [manualCode, setManualCode] = useState("")
  const [manualInvalid, setManualInvalid] = useState(false)
  const [manualLoading, setManualLoading] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const workerRef = useRef<{
    recognize: (image: string) => Promise<{ data?: { text?: string } }>
    terminate: () => Promise<unknown>
  } | null>(null)
  const scanningBusyRef = useRef(false)

  // Check native BarcodeDetector capability
  useEffect(() => {
    let active = true
    const checkBarcodeSupport = async () => {
      const Ctor = getBarcodeDetectorCtor()
      if (!Ctor) {
        if (active) {
          setBarcodeSupported(false)
          setSupportedFormats([])
        }
        return
      }
      try {
        const formats = Ctor.getSupportedFormats ? await Ctor.getSupportedFormats() : ["qr_code", ...LINEAR_BARCODE_FORMATS]
        if (active) {
          setBarcodeSupported(true)
          setSupportedFormats(formats)
        }
      } catch {
        if (active) {
          setBarcodeSupported(false)
          setSupportedFormats([])
        }
      }
    }
    checkBarcodeSupport()
    return () => {
      active = false
    }
  }, [])

  // Initialize Tesseract worker
  useEffect(() => {
    let cancelled = false
    const initWorker = async () => {
      try {
        const Tesseract = await import("tesseract.js")
        const worker = await Tesseract.createWorker("eng")
        if (!cancelled) {
          workerRef.current = worker
          setOcrReady(true)
        } else {
          await worker.terminate()
        }
      } catch (err) {
        console.error("Failed to initialize Tesseract:", err)
        if (!cancelled) {
          setError("OCR engine failed to load. You can still use Barcode/QR or manual code lookup.")
        }
      }
    }
    initWorker()
    return () => {
      cancelled = true
      if (workerRef.current) {
        workerRef.current.terminate().catch(() => {})
        workerRef.current = null
      }
    }
  }, [])

  // Close on Escape and clean up stream/timers on unmount
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop())
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [onClose])

  const waitForVideoReady = async (video: HTMLVideoElement) => {
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) return
    await new Promise<void>((resolve) => {
      const onReady = () => resolve()
      video.addEventListener("loadedmetadata", onReady, { once: true })
    })
    try {
      await video.play()
    } catch {
      // ignore autoplay block
    }
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      await new Promise((r) => setTimeout(r, 100))
    }
  }

  const startCamera = useCallback(async () => {
    try {
      setError(null)
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is not supported in this browser or non-HTTPS context. Use manual code lookup below.")
        setIsScanning(false)
        return
      }
      setIsScanning(true)

      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment", width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })

      streamRef.current = stream

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.setAttribute("playsinline", "true")
        videoRef.current.muted = true
        await waitForVideoReady(videoRef.current)
        if (videoRef.current) {
          setIsPortrait(videoRef.current.videoHeight > videoRef.current.videoWidth)
        }
      }
    } catch (err) {
      console.error("Camera access error:", err)
      setError("Unable to access camera. Check camera permissions or use the manual barcode / label lookup below.")
      setIsScanning(false)
    }
  }, [])

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    setIsScanning(false)
    setError(null)
  }, [])

  const analyzeImage = (imageData: ImageData): { hasContent: boolean; brightness: number; variance: number } => {
    const data = imageData.data
    let totalBrightness = 0
    const brightnesses: number[] = []
    const step = 16
    for (let i = 0; i < data.length; i += 4 * step) {
      const r = data[i]
      const g = data[i + 1]
      const b = data[i + 2]
      const brightness = (r + g + b) / 3
      totalBrightness += brightness
      brightnesses.push(brightness)
    }
    const avgBrightness = brightnesses.length > 0 ? totalBrightness / brightnesses.length : 0
    let variance = 0
    for (const b of brightnesses) variance += Math.pow(b - avgBrightness, 2)
    variance = brightnesses.length > 0 ? variance / brightnesses.length : 0
    const hasContent = variance > 100 && avgBrightness > 10 && avgBrightness < 245
    return { hasContent, brightness: avgBrightness, variance }
  }

  const modeHasDetectorSupport =
    barcodeSupported === true &&
    (scanMode === "qr"
      ? supportedFormats.length === 0 || supportedFormats.includes("qr_code")
      : supportedFormats.length === 0 || LINEAR_BARCODE_FORMATS.some((fmt) => supportedFormats.includes(fmt)))

  /** Capture a frame and run real OCR or real BarcodeDetector decoding */
  const captureAndScan = useCallback(async () => {
    if (scanningBusyRef.current || !videoRef.current || !canvasRef.current) return
    scanningBusyRef.current = true
    setIsProcessing(true)
    setError(null)

    try {
      const video = videoRef.current
      if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) {
        return
      }

      const canvas = canvasRef.current
      const ctx = canvas.getContext("2d")
      if (!ctx) throw new Error("Unable to get canvas context")

      canvas.width = video.videoWidth
      canvas.height = video.videoHeight

      // Draw unfiltered frame first for BarcodeDetector and frame-brightness verification
      ctx.save()
      if (mirror) {
        ctx.translate(canvas.width, 0)
        ctx.scale(-1, 1)
      }
      ctx.filter = "none"
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
      ctx.restore()

      const rawImageData = ctx.getImageData(0, 0, canvas.width, canvas.height)
      const analysis = analyzeImage(rawImageData)
      if (!analysis.hasContent) {
        setLastScanKind("warn")
        setLastScanResult("Frame too dark or blank. Adjust lighting and camera angle.")
        return
      }

      setScanCount((c) => c + 1)

      if (scanMode === "text") {
        if (!workerRef.current) {
          setLastScanKind("info")
          setLastScanResult("OCR engine is still loading — please wait a moment.")
          return
        }

        // Enhance contrast for text OCR
        ctx.save()
        if (mirror) {
          ctx.translate(canvas.width, 0)
          ctx.scale(-1, 1)
        }
        ctx.filter = "grayscale(100%) contrast(150%) brightness(120%)"
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        ctx.filter = "none"
        ctx.restore()

        setLastScanKind("info")
        setLastScanResult("Reading label text...")
        const dataUrl = canvas.toDataURL("image/png")
        const { data } = await workerRef.current.recognize(dataUrl)
        const ocrText = data?.text?.trim() || ""

        if (ocrText.length < 2) {
          setLastScanKind("warn")
          setLastScanResult("No text detected. Move closer to the medicine label.")
          return
        }

        const { medicine, term } = matchMedicineFromText(ocrText)
        if (medicine) {
          setLastScanKind("success")
          setLastScanResult(`Found: ${medicine.name} (matched "${term}")`)
          setFoundMedicine(medicine)
          stopCamera()
        } else {
          setLastScanKind("warn")
          setLastScanResult(
            `Detected text: "${ocrText.substring(0, 60)}" — No match in database. Try another angle or search manually below.`,
          )
        }
        return
      }

      // Real BarcodeDetector API scanning for barcode & qr modes
      const Ctor = getBarcodeDetectorCtor()
      if (!Ctor || !modeHasDetectorSupport) {
        setLastScanKind("warn")
        setLastScanResult(
          `Live ${scanMode === "qr" ? "QR code" : "barcode"} detection requires the browser BarcodeDetector API (unsupported in this browser). Enter the code manually below or switch to Text OCR.`,
        )
        return
      }

      const desiredFormats =
        scanMode === "qr"
          ? ["qr_code"]
          : LINEAR_BARCODE_FORMATS.filter((f) => supportedFormats.length === 0 || supportedFormats.includes(f))

      const detector = new Ctor(desiredFormats.length > 0 ? { formats: desiredFormats } : undefined)
      const detections = await detector.detect(canvas)
      const firstHit = detections.find((d) => typeof d.rawValue === "string" && d.rawValue.trim().length > 0)

      if (!firstHit || !firstHit.rawValue) {
        setLastScanKind("warn")
        setLastScanResult(
          `No ${scanMode === "qr" ? "QR code" : "barcode"} detected in frame. Center the code steadily or enter it manually below.`,
        )
        return
      }

      const decoded = firstHit.rawValue.trim()
      setManualCode(decoded)
      const { medicine, matchedVia } = await resolveCodeToMedicine(decoded)

      if (medicine) {
        setLastScanKind("success")
        setLastScanResult(`Decoded ${firstHit.format || scanMode}: ${decoded} → ${medicine.name} (${matchedVia})`)
        setFoundMedicine(medicine)
        stopCamera()
      } else {
        setLastScanKind("warn")
        setLastScanResult(
          `Decoded ${firstHit.format || scanMode}: "${decoded}" — Not found in medicine database. Refine or search by medicine name below.`,
        )
      }
    } catch (err) {
      console.error("Scan error:", err)
      setError("Failed to process camera frame. Please try again or use manual lookup below.")
    } finally {
      scanningBusyRef.current = false
      setIsProcessing(false)
    }
  }, [mirror, modeHasDetectorSupport, scanMode, stopCamera, supportedFormats])

  // Auto-capture loop
  useEffect(() => {
    if (isScanning && autoCapture && !foundMedicine) {
      if (intervalRef.current) clearInterval(intervalRef.current)
      const cadenceMs = scanMode === "text" ? 2500 : 1200
      intervalRef.current = setInterval(() => {
        void captureAndScan()
      }, cadenceMs)
      return () => {
        if (intervalRef.current) clearInterval(intervalRef.current)
        intervalRef.current = null
      }
    }
  }, [isScanning, autoCapture, captureAndScan, foundMedicine, scanMode])

  useEffect(() => {
    if (autoStart) {
      startCamera().then(() => {
        setAutoCapture(true)
      })
    }
  }, [autoStart, startCamera])

  const handleModeChange = (next: "text" | "barcode" | "qr") => {
    setScanMode(next)
    setError(null)
    setLastScanResult(null)
  }

  const handleManualLookup = async () => {
    const trimmed = manualCode.trim()
    if (!trimmed) {
      setManualInvalid(true)
      toast.warning("Enter a barcode number, QR text, or medicine name")
      return
    }

    setManualInvalid(false)
    setManualLoading(true)
    setError(null)

    try {
      const { medicine, matchedVia } = await resolveCodeToMedicine(trimmed)
      if (medicine) {
        setLastScanKind("success")
        setLastScanResult(`Found: ${medicine.name} via ${matchedVia}`)
        setFoundMedicine(medicine)
        stopCamera()
        toast.success(`Matched ${medicine.name}`)
      } else {
        setLastScanKind("warn")
        setLastScanResult(`No medicine matched "${trimmed}". Try a brand/generic name or 13-digit barcode (e.g. 8901030001234).`)
        toast.info("No match found for code")
      }
    } catch {
      setError("Lookup failed. Please check your connection and try again.")
    } finally {
      setManualLoading(false)
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="live-scanner-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="my-auto w-full max-w-3xl rounded-[32px] border border-border bg-surface/95 p-5 text-foreground shadow-2xl backdrop-blur-xl sm:p-7">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/70 pb-4">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="flex size-9 items-center justify-center rounded-full bg-muted text-foreground">
              <CameraIcon className="size-4" />
            </span>
            <div>
              <h2 id="live-scanner-title" className="font-serif text-xl tracking-tight text-foreground sm:text-2xl">
                Live Medicine Scanner
              </h2>
              <div className="mt-0.5 flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    ocrReady
                      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {ocrReady ? "OCR Ready" : "Loading OCR…"}
                </span>
                {barcodeSupported !== null && (
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      barcodeSupported
                        ? "bg-sky-500/15 text-sky-700 dark:text-sky-300"
                        : "bg-amber-500/15 text-amber-800 dark:text-amber-300"
                    }`}
                  >
                    {barcodeSupported ? "BarcodeDetector Active" : "Manual Barcode Entry"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <GlassButtonGroup aria-label="Scanner window controls" size="sm">
            <GlassButtonGroupItem
              reveal="Mirror"
              aria-pressed={mirror}
              onClick={() => setMirror((m) => !m)}
            >
              <FlipHorizontal />
            </GlassButtonGroupItem>
            <GlassButtonGroupItem reveal="Close" onClick={onClose}>
              <X />
            </GlassButtonGroupItem>
          </GlassButtonGroup>
        </div>

        <div className="mt-4 space-y-4">
          {/* Scan Mode Toggle with travelling Liquid Glass lens */}
          <div className="max-w-full overflow-x-auto pb-1">
            <div className="mx-auto w-max">
              <GlassTabs
                aria-label="Scanner mode"
                size="md"
                value={scanMode}
                onValueChange={handleModeChange}
                options={[
                  { value: "text", label: "Text OCR", icon: <Scan /> },
                  { value: "barcode", label: "Barcode", icon: <BarChart3 /> },
                  { value: "qr", label: "QR Code", icon: <QrCode /> },
                ]}
              />
            </div>
          </div>

          {/* Capability notice when BarcodeDetector isn't available for barcode/qr */}
          {scanMode !== "text" && barcodeSupported === false && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-xs text-amber-900 dark:text-amber-200">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p>
                This browser does not expose the native <code className="font-mono">BarcodeDetector</code> API for live{" "}
                {scanMode === "qr" ? "QR" : "barcode"} frames. Use the manual code lookup below or switch to{" "}
                <strong>Text OCR</strong> to read medicine labels directly.
              </p>
            </div>
          )}

          {/* Camera Viewport */}
          <div className="relative overflow-hidden rounded-2xl border border-border bg-black">
            {!isScanning && !foundMedicine ? (
              <div className="flex aspect-video flex-col items-center justify-center px-6 py-8 text-center text-white">
                <CameraIcon className="mb-3 size-11 opacity-55" />
                <p className="mb-4 text-sm text-white/80">Camera preview inactive</p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <GlassButton
                    size="md"
                    material="tinted"
                    className="bg-[#0a6cff] text-white"
                    onClick={() => {
                      setAutoCapture(false)
                      void startCamera()
                    }}
                    icon={<CameraIcon />}
                    iconPosition="start"
                  >
                    Start Camera
                  </GlassButton>
                  <GlassButton
                    size="md"
                    material="tinted"
                    className="bg-emerald-600 text-white"
                    onClick={() => {
                      setAutoCapture(true)
                      void startCamera()
                    }}
                    icon={<Scan />}
                    iconPosition="start"
                  >
                    Auto-Scan
                  </GlassButton>
                </div>
                {!ocrReady && scanMode === "text" && (
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-amber-300">
                    <Loader2 className="size-3.5 animate-spin" />
                    Loading Tesseract OCR engine…
                  </p>
                )}
              </div>
            ) : (
              <div className="relative flex w-full items-center justify-center">
                <div className="relative w-full">
                  <video
                    ref={videoRef}
                    className={`max-h-[55vh] w-full object-contain ${mirror ? "scale-x-[-1]" : ""}`}
                    playsInline
                    muted
                    autoPlay
                  />
                  <canvas ref={canvasRef} className="hidden" />

                  {/* Scan Frame Overlay */}
                  {isScanning && (
                    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                      <div
                        className={`rounded-xl border-2 bg-transparent ${
                          scanMode === "barcode"
                            ? "border-emerald-400"
                            : scanMode === "qr"
                              ? "border-violet-400"
                              : "border-sky-400"
                        }`}
                        style={{
                          width: scanMode === "barcode" ? (isPortrait ? "72%" : "60%") : "52%",
                          height: scanMode === "barcode" ? (isPortrait ? "20%" : "30%") : "50%",
                          boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.45)",
                        }}
                      >
                        <div className="absolute -top-7 right-0 left-0 text-center">
                          <span className="inline-flex items-center rounded-full bg-black/75 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm">
                            {scanMode === "barcode"
                              ? "Align barcode inside frame"
                              : scanMode === "qr"
                                ? "Center QR code in square"
                                : "Center medicine name here"}
                          </span>
                        </div>

                        {isProcessing && (
                          <div className="absolute inset-0 flex items-center justify-center">
                            <div className="rounded-full bg-black/65 p-3">
                              <Loader2 className="size-6 animate-spin text-white" />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Top status pills */}
                  {isScanning && (
                    <>
                      <div className="absolute top-3 left-3">
                        <span className="inline-flex items-center rounded-full bg-black/75 px-3 py-1 text-xs font-semibold text-white backdrop-blur-sm">
                          {scanMode === "barcode" ? "Barcode Mode" : scanMode === "qr" ? "QR Mode" : "Text OCR"}
                        </span>
                      </div>
                      {scanCount > 0 && (
                        <div className="absolute top-3 right-3">
                          <span className="inline-flex items-center rounded-full bg-black/75 px-3 py-1 text-xs font-medium text-white tabular-nums backdrop-blur-sm">
                            Scans: {scanCount}
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Found Medicine Overlay */}
            {foundMedicine && (
              <div className="relative isolate flex items-center justify-center bg-linear-to-br from-emerald-500/20 via-sky-500/20 to-indigo-500/20 p-5 sm:p-8">
                <GlassCard className="w-full max-w-md p-6">
                  <div className="text-center">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
                      <CheckCircle2 className="size-3.5" />
                      Medicine Matched
                    </span>
                    <h3 className="mt-3 font-serif text-2xl tracking-tight">{foundMedicine.name}</h3>
                    <p className="mt-0.5 text-sm opacity-75">
                      {foundMedicine.genericName} • {foundMedicine.strength}
                    </p>
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-current/5 p-3.5 text-sm">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider opacity-60">Brand</p>
                      <p className="font-semibold">{foundMedicine.brand}</p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider opacity-60">Category</p>
                      <p className="font-semibold">{foundMedicine.category}</p>
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap gap-2">
                    <GlassButton
                      size="md"
                      material="tinted"
                      className="flex-1 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                      onClick={() => {
                        onMedicineFound(foundMedicine)
                        onClose()
                      }}
                    >
                      View Details
                    </GlassButton>
                    <GlassButton
                      size="md"
                      className="flex-1"
                      onClick={() => {
                        setFoundMedicine(null)
                        setScanCount(0)
                        setLastScanResult(null)
                        void startCamera()
                      }}
                      icon={<RotateCcw />}
                      iconPosition="start"
                    >
                      Rescan
                    </GlassButton>
                  </div>
                </GlassCard>
              </div>
            )}
          </div>

          {/* Camera Scan Controls */}
          {isScanning && !foundMedicine && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              <GlassButton
                size="md"
                material={autoCapture ? "tinted" : "clear"}
                className={autoCapture ? "bg-emerald-600 text-white" : ""}
                onClick={() => setAutoCapture((v) => !v)}
                icon={autoCapture ? <RotateCcw className="animate-spin" /> : <Scan />}
                iconPosition="start"
              >
                {autoCapture ? "Auto Scanning" : "Manual Mode"}
              </GlassButton>
              {!autoCapture && (
                <GlassButton
                  size="md"
                  material="tinted"
                  className="bg-[#0a6cff] text-white"
                  onClick={() => void captureAndScan()}
                  disabled={isProcessing}
                  icon={isProcessing ? <Loader2 className="animate-spin" /> : <Scan />}
                  iconPosition="start"
                >
                  {isProcessing ? "Scanning..." : "Scan Now"}
                </GlassButton>
              )}
              <GlassButton size="md" onClick={stopCamera}>
                Stop Camera
              </GlassButton>
            </div>
          )}

          {/* Last Scan Status */}
          {lastScanResult && (
            <div
              className={`rounded-2xl border p-3.5 text-sm ${
                lastScanKind === "success"
                  ? "border-emerald-500/35 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
                  : lastScanKind === "warn"
                    ? "border-amber-500/35 bg-amber-500/10 text-amber-900 dark:text-amber-200"
                    : "border-sky-500/35 bg-sky-500/10 text-sky-900 dark:text-sky-200"
              }`}
              aria-live="polite"
            >
              <p>
                <strong>Scan status:</strong> {lastScanResult}
              </p>
            </div>
          )}

          {/* Error Display */}
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/35 bg-rose-500/10 p-3.5 text-sm text-rose-700 dark:text-rose-300" role="alert">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          {/* Real Manual Barcode / QR / Label Code Lookup */}
          <div className="rounded-2xl border border-border/70 bg-muted/35 p-4">
            <Field invalid={manualInvalid}>
              <FieldLabel className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Manual Barcode / QR Code / Label Lookup
              </FieldLabel>
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <GlassInput
                  size="md"
                  value={manualCode}
                  onValueChange={(v) => {
                    setManualCode(v)
                    if (v.trim()) setManualInvalid(false)
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault()
                      void handleManualLookup()
                    }
                  }}
                  start={<BarChart3 />}
                  placeholder="Enter barcode (e.g. 8901030001234), QR text, or medicine name"
                  clearLabel="Clear scanner code"
                  className="w-full"
                />
                <GlassButton
                  size="md"
                  material="tinted"
                  className="shrink-0 bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                  onClick={() => void handleManualLookup()}
                  disabled={manualLoading}
                  icon={manualLoading ? <Loader2 className="animate-spin" /> : <Search />}
                  iconPosition="start"
                >
                  {manualLoading ? "Looking up..." : "Lookup"}
                </GlassButton>
              </div>
              <div className="mt-1">
                <GlassInputError match={manualInvalid}>
                  Enter a barcode number, QR payload, or medicine name.
                </GlassInputError>
              </div>
            </Field>
            <p className="mt-2 text-xs text-muted-foreground">
              {autoCapture && isScanning
                ? `Auto-scan is active (${scanMode === "text" ? "OCR every 2.5s" : "code check every 1.2s"}).`
                : "Camera OCR & BarcodeDetector run locally in your browser. Or paste/type any barcode or label text above."}
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default LiveCameraScanner

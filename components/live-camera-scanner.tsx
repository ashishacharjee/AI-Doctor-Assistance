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
  Flashlight,
  FlipHorizontal,
  Loader2,
  QrCode,
  RotateCcw,
  Scan,
  Search,
  Sparkles,
  SwitchCamera,
  Upload,
  X,
  ZoomIn,
} from "lucide-react"
import type { Medicine } from "@/lib/medicine-database"
import {
  ALL_BARCODE_FORMATS,
  assessFrameQuality,
  cropAndZoomCanvas,
  detectBarcodesOnCanvases,
  getSharedOcrWorker,
  resolveCodeToMedicine,
  runSerializedOcr,
  scanLiveFrameWithWorker,
  scanMedicineFromCanvas,
  scanMedicineFromFile,
  type ScoredMedicineMatch,
  type TesseractWorkerLike,
} from "@/lib/medicine-scanner"

interface LiveCameraScannerProps {
  onMedicineFound: (medicine: Medicine) => void
  onClose: () => void
  autoStart?: boolean
  catalog?: Medicine[]
}

const LINEAR_BARCODE_FORMATS = ALL_BARCODE_FORMATS.filter(
  (f) => f !== "qr_code" && f !== "data_matrix",
)

export function LiveCameraScanner({ onMedicineFound, onClose, autoStart = false, catalog }: LiveCameraScannerProps) {
  const [isScanning, setIsScanning] = useState(false)
  const [scanMode, setScanMode] = useState<"text" | "barcode" | "qr">("text")
  const [error, setError] = useState<string | null>(null)
  const [lastScanResult, setLastScanResult] = useState<string | null>(null)
  const [lastScanKind, setLastScanKind] = useState<"info" | "success" | "warn">("info")
  const [isProcessing, setIsProcessing] = useState(false)
  const [autoCapture, setAutoCapture] = useState<boolean>(autoStart)
  const [isPortrait, setIsPortrait] = useState<boolean>(false)
  const [mirror, setMirror] = useState<boolean>(false)
  const [digitalZoom, setDigitalZoom] = useState<1 | 1.5 | 2>(1)
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [videoDevices, setVideoDevices] = useState<MediaDeviceInfo[]>([])
  const [activeDeviceId, setActiveDeviceId] = useState<string | null>(null)
  const [foundMedicine, setFoundMedicine] = useState<Medicine | null>(null)
  const [foundMatch, setFoundMatch] = useState<ScoredMedicineMatch | null>(null)
  const [candidateMatches, setCandidateMatches] = useState<ScoredMedicineMatch[]>([])
  const [ocrReady, setOcrReady] = useState(false)
  const [scanCount, setScanCount] = useState(0)

  const [nativeBarcodeAvailable, setNativeBarcodeAvailable] = useState<boolean | null>(null)
  const [manualCode, setManualCode] = useState("")
  const [manualInvalid, setManualInvalid] = useState(false)
  const [manualLoading, setManualLoading] = useState(false)

  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const uploadFallbackRef = useRef<HTMLInputElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const workerRef = useRef<TesseractWorkerLike | null>(null)
  const sparsePsmRef = useRef<string>("11")
  const consensusRef = useRef<{ id: string; count: number }>({ id: "", count: 0 })
  const scanningBusyRef = useRef(false)
  const cameraGenRef = useRef(0)

  // Check native BarcodeDetector capability (ZXing pure-JS decoder is always available as universal fallback)
  useEffect(() => {
    const hasNative =
      typeof window !== "undefined" &&
      typeof (window as unknown as { BarcodeDetector?: unknown }).BarcodeDetector === "function"
    setNativeBarcodeAvailable(hasNative)
  }, [])

  // Initialize shared singleton Tesseract worker cleanly without race conditions
  useEffect(() => {
    let cancelled = false
    const initWorker = async () => {
      try {
        const { worker, psmSparse } = await getSharedOcrWorker()
        sparsePsmRef.current = psmSparse
        if (!cancelled) {
          workerRef.current = worker
          setOcrReady(true)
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
      workerRef.current = null
    }
  }, [])

  const stopCamera = useCallback(() => {
    cameraGenRef.current += 1
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop())
      streamRef.current = null
    }
    if (videoRef.current && videoRef.current.srcObject) {
      videoRef.current.srcObject = null
    }
    if (intervalRef.current) {
      clearInterval(intervalRef.current)
      intervalRef.current = null
    }
    consensusRef.current = { id: "", count: 0 }
    setTorchOn(false)
    setTorchSupported(false)
    setIsScanning(false)
    setError(null)
  }, [])

  const handleCloseModal = useCallback(() => {
    stopCamera()
    onClose()
  }, [onClose, stopCamera])

  // Close on Escape and clean up stream/timers on unmount
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") handleCloseModal()
    }
    window.addEventListener("keydown", onKeyDown)
    return () => {
      window.removeEventListener("keydown", onKeyDown)
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop())
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
  }, [handleCloseModal])

  // Ensure <video> always binds streamRef when mounted after setIsScanning(true)
  useEffect(() => {
    const video = videoRef.current
    const stream = streamRef.current
    if (!isScanning || !video || !stream) return
    if (video.srcObject !== stream) {
      video.srcObject = stream
      video.setAttribute("playsinline", "true")
      video.muted = true
      void video.play().catch(() => {})
    }
  }, [isScanning])

  const waitForVideoReady = async (video: HTMLVideoElement) => {
    try {
      await video.play()
    } catch {
      // ignore autoplay block
    }
    if (video.videoWidth > 0 && video.videoHeight > 0 && video.readyState >= 1) return
    await new Promise<void>((resolve) => {
      let settled = false
      const done = () => {
        if (settled) return
        settled = true
        video.removeEventListener("loadedmetadata", done)
        video.removeEventListener("loadeddata", done)
        video.removeEventListener("canplay", done)
        window.clearTimeout(timer)
        resolve()
      }
      const timer = window.setTimeout(done, 1500)
      video.addEventListener("loadedmetadata", done)
      video.addEventListener("loadeddata", done)
      video.addEventListener("canplay", done)
      if (video.videoWidth > 0 && video.readyState >= 1) done()
    })
  }

  const startCamera = useCallback(async (preferredDeviceId?: string | null): Promise<boolean> => {
    const myGen = ++cameraGenRef.current
    try {
      setError(null)
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Camera access is not supported in this browser or non-HTTPS context. Use Upload Photo or Manual Lookup below.")
        setIsScanning(false)
        return false
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop())
        streamRef.current = null
      }
      setTorchOn(false)
      setTorchSupported(false)
      setIsScanning(true)

      const chosenId = preferredDeviceId !== undefined ? preferredDeviceId : activeDeviceId
      const videoConstraints: MediaTrackConstraints = chosenId
        ? { deviceId: { exact: chosenId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        : { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } }

      let stream: MediaStream
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints, audio: false })
      } catch {
        if (cameraGenRef.current !== myGen) return false
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false })
      }

      if (cameraGenRef.current !== myGen) {
        stream.getTracks().forEach((t) => t.stop())
        return false
      }

      streamRef.current = stream

      // Inspect track capabilities (continuous autofocus + torch + active device)
      const videoTrack = stream.getVideoTracks()[0]
      if (videoTrack) {
        const caps = (videoTrack.getCapabilities?.() ?? {}) as {
          torch?: boolean
          focusMode?: string[]
          deviceId?: string
        }
        if (caps.deviceId) setActiveDeviceId(caps.deviceId)
        if (caps.torch) setTorchSupported(true)
        if (Array.isArray(caps.focusMode) && caps.focusMode.includes("continuous")) {
          videoTrack
            .applyConstraints({ advanced: [{ focusMode: "continuous" } as unknown as MediaTrackConstraintSet] })
            .catch(() => {})
        }
      }

      // Enumerate available cameras once permissions are granted
      if (navigator.mediaDevices.enumerateDevices) {
        navigator.mediaDevices
          .enumerateDevices()
          .then((devs) => setVideoDevices(devs.filter((d) => d.kind === "videoinput")))
          .catch(() => {})
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.setAttribute("playsinline", "true")
        videoRef.current.muted = true
        await waitForVideoReady(videoRef.current)
        if (videoRef.current && videoRef.current.videoWidth > 0) {
          setIsPortrait(videoRef.current.videoHeight > videoRef.current.videoWidth)
        }
      }
      return true
    } catch (err) {
      if (cameraGenRef.current !== myGen) return false
      console.error("Camera access error:", err)
      setError("Unable to access camera. Check camera permissions, or use Upload Photo / Manual Lookup below.")
      setIsScanning(false)
      return false
    }
  }, [activeDeviceId])

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks()[0]
    if (!track) return
    const next = !torchOn
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as unknown as MediaTrackConstraintSet] })
      setTorchOn(next)
    } catch {
      setTorchSupported(false)
    }
  }

  const switchCameraDevice = () => {
    if (videoDevices.length < 2) return
    const currentIdx = videoDevices.findIndex((d) => d.deviceId === activeDeviceId)
    const nextDevice = videoDevices[(currentIdx + 1) % videoDevices.length]
    if (nextDevice?.deviceId) {
      setActiveDeviceId(nextDevice.deviceId)
      void startCamera(nextDevice.deviceId)
    }
  }

  const captureVideoToCanvas = useCallback((): HTMLCanvasElement | null => {
    if (!videoRef.current || !canvasRef.current) return null
    const video = videoRef.current
    if (video.readyState < 2 || video.videoWidth === 0 || video.videoHeight === 0) return null
    const canvas = canvasRef.current
    const ctx = canvas.getContext("2d")
    if (!ctx) return null
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    ctx.save()
    if (mirror) {
      ctx.translate(canvas.width, 0)
      ctx.scale(-1, 1)
    }
    ctx.filter = "none"
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
    ctx.restore()
    return cropAndZoomCanvas(canvas, digitalZoom)
  }, [digitalZoom, mirror])

  /** Full 6-pass high-accuracy capture directly on current live camera frame */
  const runHighResSnapshotPass = async () => {
    if (scanningBusyRef.current) return
    const workingCanvas = captureVideoToCanvas()
    if (!workingCanvas) {
      setLastScanKind("warn")
      setLastScanResult("Camera video is still loading — wait a second and tap Capture High-Res again.")
      return
    }
    if (workingCanvas.width < 40 || workingCanvas.height < 40) {
      setLastScanKind("warn")
      setLastScanResult("Camera resolution is still initializing — please wait a moment and try again.")
      return
    }
    scanningBusyRef.current = true
    setIsProcessing(true)
    setError(null)
    setLastScanKind("info")
    setLastScanResult("Running high-accuracy multi-orientation & anti-glare scan on frame...")

    try {
      const result = await scanMedicineFromCanvas(workingCanvas, {
        catalog,
        onProgress: (_, msg) => setLastScanResult(msg),
      })
      if (result.best) {
        setLastScanKind("success")
        setLastScanResult(
          `Verified ${result.best.medicine.name} (${result.best.confidence}% via ${result.matchedVia || result.passUsed})`,
        )
        setFoundMedicine(result.best.medicine)
        setFoundMatch(result.best)
        setCandidateMatches(result.candidates)
        stopCamera()
      } else {
        setLastScanKind("warn")
        setLastScanResult(
          result.ocrText
            ? `Read "${result.ocrText.slice(0, 75)}" — no confident database match. Try zooming in or Upload Photo.`
            : "No crisp medicine text or barcode detected in snapshot. Adjust light & focus.",
        )
      }
    } catch {
      setError("Failed to scan snapshot. Please try again.")
    } finally {
      scanningBusyRef.current = false
      setIsProcessing(false)
    }
  }

  /** Capture a frame, check optical quality, and run multi-pass OCR or universal Barcode/QR decoding */
  const captureAndScan = useCallback(async () => {
    if (scanningBusyRef.current) return
    scanningBusyRef.current = true
    setIsProcessing(true)
    setError(null)

    try {
      const canvas = captureVideoToCanvas()
      if (!canvas) return

      const quality = assessFrameQuality(canvas)
      if (!quality.ok) {
        setLastScanKind("warn")
        setLastScanResult(quality.reason || "Adjust lighting and focus on the medicine label.")
        return
      }

      setScanCount((c) => c + 1)

      if (scanMode === "text") {
        // Opportunistic universal barcode check even in text mode
        const quickCode = await detectBarcodesOnCanvases([canvas])
        if (quickCode) {
          const resolved = await resolveCodeToMedicine(quickCode.rawValue, catalog)
          if (resolved.medicine) {
            setLastScanKind("success")
            setLastScanResult(`Decoded ${quickCode.format}: ${quickCode.rawValue} → ${resolved.medicine.name}`)
            setFoundMedicine(resolved.medicine)
            setFoundMatch(resolved.candidates[0] || null)
            setCandidateMatches(resolved.candidates)
            stopCamera()
            return
          }
        }

        setLastScanKind("info")
        setLastScanResult(
          workerRef.current
            ? "Analyzing centered label, rotation & anti-glare contrast..."
            : "Finishing OCR engine setup and scanning frame...",
        )
        const matchResult = await runSerializedOcr(({ worker, psmSparse }) => {
          workerRef.current = worker
          sparsePsmRef.current = psmSparse
          setOcrReady(true)
          return scanLiveFrameWithWorker(worker, canvas, {
            sparsePsm: psmSparse,
            catalog,
          })
        })

        if (matchResult.best) {
          const best = matchResult.best
          const prev = consensusRef.current
          const nextCount = prev.id === best.medicine.id ? prev.count + 1 : 1
          consensusRef.current = { id: best.medicine.id, count: nextCount }

          // Require >= 90% single-frame confidence OR 2 agreeing frames in Auto-Scan
          const confirmed = !autoCapture || best.confidence >= 90 || nextCount >= 2
          if (confirmed) {
            setLastScanKind("success")
            setLastScanResult(
              `Matched ${best.medicine.name} (${best.confidence}% via ${best.matchedTerms.join(", ")})`,
            )
            setFoundMedicine(best.medicine)
            setFoundMatch(best)
            setCandidateMatches(matchResult.candidates)
            stopCamera()
          } else {
            setLastScanKind("info")
            setLastScanResult(
              `Spotted ${best.medicine.name} (${best.confidence}%) — hold steady to confirm...`,
            )
          }
          return
        }

        consensusRef.current = { id: "", count: 0 }
        setLastScanKind("warn")
        setLastScanResult(
          matchResult.ocrText.length >= 3
            ? `Read "${matchResult.ocrText.slice(0, 60)}" — move closer, try 1.5x Zoom, or tap Capture High-Res.`
            : "No crisp medicine text detected yet. Center the brand name inside the frame.",
        )
        return
      }

      // Universal Native + ZXing Barcode/QR scanning across full + central 1.45x macro crop
      const desiredFormats =
        scanMode === "qr" ? ["qr_code", "data_matrix"] : LINEAR_BARCODE_FORMATS

      const zoomedBarcodeCrop = digitalZoom < 1.2 ? cropAndZoomCanvas(canvas, 1.45) : canvas
      const barcodeFrames = zoomedBarcodeCrop === canvas ? [canvas] : [canvas, zoomedBarcodeCrop]
      const firstHit = await detectBarcodesOnCanvases(barcodeFrames, desiredFormats)
      if (!firstHit) {
        setLastScanKind("warn")
        setLastScanResult(
          `No ${scanMode === "qr" ? "QR code" : "barcode"} detected in frame. Center it steadily or try 1.5x Zoom.`,
        )
        return
      }

      const decoded = firstHit.rawValue
      setManualCode(decoded)
      const resolved = await resolveCodeToMedicine(decoded, catalog)

      if (resolved.medicine) {
        setLastScanKind("success")
        setLastScanResult(`Decoded ${firstHit.format || scanMode}: ${decoded} → ${resolved.medicine.name} (${resolved.matchedVia})`)
        setFoundMedicine(resolved.medicine)
        setFoundMatch(resolved.candidates[0] || null)
        setCandidateMatches(resolved.candidates)
        stopCamera()
      } else {
        setLastScanKind("warn")
        setLastScanResult(
          `Decoded ${firstHit.format || scanMode}: "${decoded}" — Not found in medicine database. Refine or search by medicine name below.`,
        )
      }
    } catch (err) {
      console.error("Scan error:", err)
      setError("Failed to process camera frame. Please try again or use Upload Photo / Manual Lookup.")
    } finally {
      scanningBusyRef.current = false
      setIsProcessing(false)
    }
  }, [autoCapture, captureVideoToCanvas, catalog, digitalZoom, scanMode, stopCamera])

  const handleUploadPhotoFallback = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    setIsProcessing(true)
    setError(null)
    setLastScanKind("info")
    setLastScanResult("Scanning uploaded label with multi-pass OCR & barcode checks...")

    try {
      const result = await scanMedicineFromFile(file, {
        catalog,
        onProgress: (_, msg) => setLastScanResult(msg),
      })
      if (result.best) {
        setLastScanKind("success")
        setLastScanResult(
          `Matched ${result.best.medicine.name} (${result.best.confidence}% via ${result.matchedVia || result.passUsed})`,
        )
        setFoundMedicine(result.best.medicine)
        setFoundMatch(result.best)
        setCandidateMatches(result.candidates)
        stopCamera()
      } else {
        setLastScanKind("warn")
        setLastScanResult(
          result.ocrText
            ? `Read "${result.ocrText.slice(0, 70)}" — couldn't match confidently. Try another angle or Manual Lookup.`
            : "Could not read text or barcode from the photo. Try a sharper image.",
        )
      }
    } catch {
      setError("Could not process photo. Please try a clearer image.")
    } finally {
      setIsProcessing(false)
    }
  }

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
      startCamera().then((ok) => {
        if (ok) setAutoCapture(true)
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
      const resolved = await resolveCodeToMedicine(trimmed, catalog)
      if (resolved.medicine) {
        setLastScanKind("success")
        setLastScanResult(`Found: ${resolved.medicine.name} via ${resolved.matchedVia}`)
        setFoundMedicine(resolved.medicine)
        setFoundMatch(resolved.candidates[0] || null)
        setCandidateMatches(resolved.candidates)
        stopCamera()
        toast.success(`Matched ${resolved.medicine.name}`)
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
                {nativeBarcodeAvailable !== null && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-700 dark:text-sky-300">
                    {nativeBarcodeAvailable ? "Barcode + ZXing Active" : "ZXing Universal Barcode/QR"}
                  </span>
                )}
              </div>
            </div>
          </div>

          <GlassButtonGroup aria-label="Scanner window controls" size="sm">
            {isScanning && videoDevices.length > 1 && (
              <GlassButtonGroupItem reveal="Switch Cam" onClick={switchCameraDevice}>
                <SwitchCamera />
              </GlassButtonGroupItem>
            )}
            {isScanning && torchSupported && (
              <GlassButtonGroupItem reveal="Light" aria-pressed={torchOn} onClick={() => void toggleTorch()}>
                <Flashlight />
              </GlassButtonGroupItem>
            )}
            <GlassButtonGroupItem
              reveal="Mirror"
              aria-pressed={mirror}
              onClick={() => setMirror((m) => !m)}
            >
              <FlipHorizontal />
            </GlassButtonGroupItem>
            <GlassButtonGroupItem reveal="Close" onClick={handleCloseModal}>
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
                  <GlassButton
                    size="md"
                    material="clear"
                    className="border border-white/25 text-white hover:bg-white/10"
                    onClick={() => uploadFallbackRef.current?.click()}
                    disabled={isProcessing}
                    icon={isProcessing ? <Loader2 className="animate-spin" /> : <Upload />}
                    iconPosition="start"
                  >
                    Upload Photo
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
              <div className="relative flex w-full items-center justify-center overflow-hidden">
                <div className="relative w-full">
                  <video
                    ref={videoRef}
                    className="max-h-[55vh] w-full object-contain transition-transform duration-200"
                    style={{
                      transform: `${mirror ? "scaleX(-1) " : ""}scale(${digitalZoom})`,
                    }}
                    onResize={(e) => {
                      const v = e.currentTarget
                      if (v.videoWidth > 40) setIsPortrait(v.videoHeight > v.videoWidth)
                    }}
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
                      Medicine Matched{foundMatch ? ` • ${foundMatch.confidence}%` : ""}
                    </span>
                    <h3 className="mt-3 font-serif text-2xl tracking-tight">{foundMedicine.name}</h3>
                    <p className="mt-0.5 text-sm opacity-75">
                      {foundMedicine.genericName} • {foundMedicine.strength}
                    </p>
                    {foundMatch && foundMatch.matchedTerms.length > 0 && (
                      <p className="mt-1 text-xs opacity-65">
                        Verified signals: {foundMatch.matchedTerms.join(" • ")}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-2xl bg-current/5 p-3.5 text-sm">
                    <div>
                      <p className="text-[11px] uppercase tracking-wider opacity-60">Brand &amp; Form</p>
                      <p className="font-semibold">
                        {foundMedicine.brand} · {foundMedicine.form}
                      </p>
                    </div>
                    <div>
                      <p className="text-[11px] uppercase tracking-wider opacity-60">Category</p>
                      <p className="font-semibold">{foundMedicine.category}</p>
                    </div>
                  </div>

                  {candidateMatches.length > 1 && (
                    <div className="mt-3 space-y-1.5 text-left">
                      <p className="text-[11px] font-medium uppercase tracking-wider opacity-65">
                        Close Candidates
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {candidateMatches.slice(0, 4).map((cand) => (
                          <button
                            key={cand.medicine.id}
                            type="button"
                            onClick={() => {
                              setFoundMedicine(cand.medicine)
                              setFoundMatch(cand)
                            }}
                            className={`cursor-pointer rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                              foundMedicine.id === cand.medicine.id
                                ? "border-emerald-500 bg-emerald-500/20"
                                : "border-border bg-surface/60 hover:bg-muted"
                            }`}
                          >
                            {cand.medicine.name} ({cand.medicine.strength}) • {cand.confidence}%
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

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
                        setFoundMatch(null)
                        setCandidateMatches([])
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
          <input
            ref={uploadFallbackRef}
            type="file"
            accept="image/*"
            onChange={handleUploadPhotoFallback}
            className="hidden"
          />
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
              <GlassButton
                size="md"
                material="tinted"
                className="bg-[#0a6cff] text-white"
                onClick={() => void runHighResSnapshotPass()}
                disabled={isProcessing}
                icon={isProcessing ? <Loader2 className="animate-spin" /> : <Sparkles />}
                iconPosition="start"
              >
                {isProcessing ? "Scanning..." : "Capture High-Res"}
              </GlassButton>
              <GlassButton
                size="md"
                onClick={() =>
                  setDigitalZoom((z) => (z === 1 ? 1.5 : z === 1.5 ? 2 : 1))
                }
                icon={<ZoomIn />}
                iconPosition="start"
              >
                Zoom {digitalZoom}x
              </GlassButton>
              <GlassButton
                size="md"
                material="clear"
                onClick={() => uploadFallbackRef.current?.click()}
                disabled={isProcessing}
                icon={<Upload />}
                iconPosition="start"
              >
                Upload Photo
              </GlassButton>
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

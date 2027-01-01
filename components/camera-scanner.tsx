"use client"

import type React from "react"
import { useState, useRef, useEffect, useCallback } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Camera,
  Upload,
  X,
  RotateCcw,
  RotateCw,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  Video,
} from "lucide-react"
import {
  loadFileToCanvas,
  rotateCanvas,
  scanMedicineFromCanvas,
  type ScoredMedicineMatch,
} from "@/lib/medicine-scanner"
import type { Medicine } from "@/lib/medicine-database"

interface CameraScannerProps {
  onResult: (extractedText: string) => void
  onMedicineFound?: (medicine: Medicine) => void
  onClose: () => void
  catalog?: Medicine[]
}

export function CameraScanner({ onResult, onMedicineFound, onClose, catalog }: CameraScannerProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [isLiveStream, setIsLiveStream] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusMessage, setStatusMessage] = useState("Ready to scan medicine packaging")
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [bestMatch, setBestMatch] = useState<ScoredMedicineMatch | null>(null)
  const [candidates, setCandidates] = useState<ScoredMedicineMatch[]>([])
  const [ocrText, setOcrText] = useState("")
  const [error, setError] = useState<string | null>(null)

  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const workingCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileNameHintRef = useRef<string | undefined>(undefined)

  const stopLiveStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop())
      streamRef.current = null
    }
    setIsLiveStream(false)
  }, [])

  useEffect(() => {
    return () => {
      stopLiveStream()
      if (capturedImage && capturedImage.startsWith("blob:")) URL.revokeObjectURL(capturedImage)
    }
  }, [capturedImage, stopLiveStream])

  useEffect(() => {
    const video = videoRef.current
    const stream = streamRef.current
    if (!isLiveStream || !video || !stream) return
    if (video.srcObject !== stream) {
      video.srcObject = stream
      video.setAttribute("playsinline", "true")
      video.muted = true
      void video.play().catch(() => {})
    }
  }, [isLiveStream])

  const selectCandidate = (match: ScoredMedicineMatch) => {
    setBestMatch(match)
    onMedicineFound?.(match.medicine)
    onResult(match.medicine.name)
    onClose()
  }

  const runScanOnCanvas = useCallback(
    async (canvas: HTMLCanvasElement, hintName?: string) => {
      workingCanvasRef.current = canvas
      const previewUrl = canvas.toDataURL("image/jpeg", 0.9)
      setCapturedImage(previewUrl)
      setIsProcessing(true)
      setError(null)
      setBestMatch(null)
      setCandidates([])
      setOcrText("")
      setProgress(10)

      try {
        const result = await scanMedicineFromCanvas(canvas, {
          catalog,
          fileNameHint: hintName,
          onProgress: (pct, msg) => {
            setProgress(pct)
            setStatusMessage(msg)
          },
        })

        setOcrText(result.ocrText)
        setCandidates(result.candidates)

        if (result.best) {
          setBestMatch(result.best)
          if (result.best.confidence >= 84 || result.candidates.length === 1) {
            onMedicineFound?.(result.best.medicine)
            onResult(result.best.medicine.name)
            onClose()
          }
        } else {
          setError(
            result.ocrText
              ? "Label text didn't match confidently. Try Rotate 90° if sideways, or take a closer photo of the brand name."
              : "No readable text or barcode found. Move closer, tilt to remove foil glare, and retry.",
          )
        }
      } catch (err) {
        console.error("CameraScanner error:", err)
        setError("Failed to scan packaging image. Please try another angle.")
      } finally {
        setIsProcessing(false)
      }
    },
    [catalog, onClose, onMedicineFound, onResult],
  )

  const handleCameraCapture = () => cameraInputRef.current?.click()
  const handleUploadImage = () => fileInputRef.current?.click()

  const startLiveStream = async () => {
    try {
      setError(null)
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Live camera stream is unavailable here. Use Open Camera or Upload Image.")
        return
      }
      setIsLiveStream(true)
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        videoRef.current.setAttribute("playsinline", "true")
        videoRef.current.muted = true
        await videoRef.current.play().catch(() => {})
      }
    } catch {
      stopLiveStream()
      setError("Could not access camera stream. Use Take Photo or Upload Image instead.")
    }
  }

  const captureFromLiveStream = () => {
    const video = videoRef.current
    if (!video || video.videoWidth === 0 || video.videoHeight === 0) {
      setError("Camera frame is still initializing — please wait a second and tap Capture & Scan again.")
      return
    }
    const c = document.createElement("canvas")
    c.width = video.videoWidth
    c.height = video.videoHeight
    const ctx = c.getContext("2d")
    ctx?.drawImage(video, 0, 0, c.width, c.height)
    stopLiveStream()
    fileNameHintRef.current = undefined
    void runScanOnCanvas(c)
  }

  const rotateAndRescan = () => {
    if (!workingCanvasRef.current || isProcessing) return
    const rotated = rotateCanvas(workingCanvasRef.current, 90)
    void runScanOnCanvas(rotated, fileNameHintRef.current)
  }

  const processFile = async (file: File) => {
    if (!file || !file.type.startsWith("image/")) {
      setError("Please select a valid image file.")
      return
    }
    fileNameHintRef.current = file.name
    setIsProcessing(true)
    setError(null)
    try {
      const canvas = await loadFileToCanvas(file)
      await runScanOnCanvas(canvas, file.name)
    } catch {
      setIsProcessing(false)
      setError("Could not decode that image file. Try JPG or PNG.")
    }
  }

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (file) void processFile(file)
  }

  const retryCapture = () => {
    stopLiveStream()
    workingCanvasRef.current = null
    setCapturedImage(null)
    setError(null)
    setBestMatch(null)
    setCandidates([])
    setOcrText("")
    setProgress(0)
    setIsProcessing(false)
  }

  return (
    <Card className="w-full max-w-md mx-auto border-border bg-surface/95 text-foreground backdrop-blur-xl">
      <CardHeader className="flex flex-row items-center justify-between border-b border-border/60">
        <CardTitle className="flex items-center text-base font-semibold">
          <Camera className="h-5 w-5 mr-2" />
          Medicine Packaging Scanner
        </CardTitle>
        <Button variant="ghost" size="sm" onClick={onClose} aria-label="Close scanner">
          <X className="h-4 w-4" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-4 pt-5">
        {isLiveStream && (
          <div className="space-y-3">
            <div className="overflow-hidden rounded-xl border border-border bg-black">
              <video ref={videoRef} className="w-full max-h-60 object-contain" playsInline muted autoPlay />
            </div>
            <div className="flex gap-2">
              <Button onClick={captureFromLiveStream} className="flex-1">
                <Camera className="h-4 w-4 mr-2" />
                Capture &amp; Scan
              </Button>
              <Button onClick={stopLiveStream} variant="outline">
                Cancel
              </Button>
            </div>
          </div>
        )}

        {!isLiveStream && !capturedImage && !isProcessing && (
          <>
            <div className="text-center space-y-2.5">
              <p className="text-sm text-muted-foreground">
                Use live camera, capture a photo, or upload a strip/bottle image
              </p>

              <Button onClick={() => void startLiveStream()} className="w-full">
                <Video className="h-4 w-4 mr-2" />
                Live Camera View
              </Button>

              <Button onClick={handleCameraCapture} variant="secondary" className="w-full">
                <Camera className="h-4 w-4 mr-2" />
                Take Photo (Camera App)
              </Button>

              <Button onClick={handleUploadImage} variant="outline" className="w-full">
                <Upload className="h-4 w-4 mr-2" />
                Upload Image
              </Button>

              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={handleImageChange}
                className="hidden"
              />
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageChange} className="hidden" />
            </div>

            <div className="rounded-xl border border-border bg-muted/40 p-3.5 text-left">
              <h4 className="font-semibold text-foreground text-xs uppercase tracking-wider mb-2">
                Accuracy Tips
              </h4>
              <ul className="text-xs text-muted-foreground space-y-1">
                <li>• Focus cleanly on brand &amp; salt lines (e.g. Dolo-650 / 650mg) or barcode</li>
                <li>• Tilt foil strips slightly to eliminate overhead flash glare</li>
                <li>• Vertical &amp; inverted foil text are decoded automatically</li>
              </ul>
            </div>
          </>
        )}

        {isProcessing && (
          <div className="text-center space-y-3">
            {capturedImage && (
              <div className="relative overflow-hidden rounded-xl border border-border">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={capturedImage} alt="Processing medicine" className="w-full max-h-56 object-contain bg-black opacity-80" />
                <Badge className="absolute top-2 right-2 bg-sky-600 text-white">Analyzing {progress}%</Badge>
              </div>
            )}
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div className="h-full bg-emerald-500 transition-all duration-200" style={{ width: `${progress}%` }} />
            </div>
            <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              <span>{statusMessage}</span>
            </div>
          </div>
        )}

        {!isProcessing && bestMatch && (
          <div className="space-y-3">
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4" />
                  Best Match ({bestMatch.confidence}%)
                </span>
                <span className="text-xs text-muted-foreground">{bestMatch.medicine.strength}</span>
              </div>
              <p className="mt-1 font-serif text-lg font-medium text-foreground">
                {bestMatch.medicine.name} ({bestMatch.medicine.brand})
              </p>
              <p className="text-xs text-muted-foreground">{bestMatch.medicine.genericName}</p>
              <Button onClick={() => selectCandidate(bestMatch)} className="mt-3 w-full" size="sm">
                Confirm &amp; View Details
              </Button>
            </div>

            {candidates.length > 1 && (
              <div className="space-y-1.5">
                <p className="text-xs font-medium text-muted-foreground">Other possible matches:</p>
                <div className="flex flex-wrap gap-1.5">
                  {candidates.slice(1, 4).map((cand) => (
                    <Button
                      key={cand.medicine.id}
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => selectCandidate(cand)}
                    >
                      {cand.medicine.name} ({cand.medicine.strength}) • {cand.confidence}%
                    </Button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {!isProcessing && capturedImage && !bestMatch && (
          <div className="space-y-2.5">
            <div className="relative overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={capturedImage} alt="Captured medicine" className="w-full max-h-56 object-contain bg-black" />
              <Badge className="absolute top-2 right-2 bg-muted text-foreground">Scanned</Badge>
            </div>
            <div className="flex gap-2">
              <Button onClick={rotateAndRescan} variant="outline" size="sm" className="flex-1">
                <RotateCw className="h-3.5 w-3.5 mr-1.5" />
                Rotate 90° &amp; Re-Scan
              </Button>
              <Button onClick={retryCapture} variant="outline" size="sm" className="flex-1">
                <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
                New Photo
              </Button>
            </div>
          </div>
        )}

        {error && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3.5 text-amber-900 dark:text-amber-200 space-y-2">
            <div className="flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <p className="text-xs leading-relaxed">{error}</p>
            </div>
            {ocrText && (
              <p className="rounded bg-black/5 px-2 py-1 font-mono text-[11px] opacity-80 dark:bg-white/5">
                Read: {ocrText.slice(0, 140)}
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  )
}

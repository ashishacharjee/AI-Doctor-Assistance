"use client"

import type React from "react"
import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Camera, Upload, X, RotateCcw, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react"
import { scanMedicineFromFile, type ScoredMedicineMatch } from "@/lib/medicine-scanner"
import type { Medicine } from "@/lib/medicine-database"

interface CameraScannerProps {
  onResult: (extractedText: string) => void
  onMedicineFound?: (medicine: Medicine) => void
  onClose: () => void
  catalog?: Medicine[]
}

export function CameraScanner({ onResult, onMedicineFound, onClose, catalog }: CameraScannerProps) {
  const [isProcessing, setIsProcessing] = useState(false)
  const [progress, setProgress] = useState(0)
  const [statusMessage, setStatusMessage] = useState("Ready to scan medicine packaging")
  const [capturedImage, setCapturedImage] = useState<string | null>(null)
  const [bestMatch, setBestMatch] = useState<ScoredMedicineMatch | null>(null)
  const [candidates, setCandidates] = useState<ScoredMedicineMatch[]>([])
  const [ocrText, setOcrText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    return () => {
      if (capturedImage) URL.revokeObjectURL(capturedImage)
    }
  }, [capturedImage])

  const handleCameraCapture = () => {
    cameraInputRef.current?.click()
  }

  const handleUploadImage = () => {
    fileInputRef.current?.click()
  }

  const selectCandidate = (match: ScoredMedicineMatch) => {
    setBestMatch(match)
    onMedicineFound?.(match.medicine)
    onResult(match.medicine.name)
    onClose()
  }

  const processImage = async (file: File) => {
    if (!file || !file.type.startsWith("image/")) {
      setError("Please select a valid image file.")
      return
    }

    if (capturedImage) URL.revokeObjectURL(capturedImage)
    const imageUrl = URL.createObjectURL(file)
    setCapturedImage(imageUrl)
    setIsProcessing(true)
    setError(null)
    setBestMatch(null)
    setCandidates([])
    setOcrText("")
    setProgress(5)

    try {
      const result = await scanMedicineFromFile(file, {
        catalog,
        onProgress: (pct, msg) => {
          setProgress(pct)
          setStatusMessage(msg)
        },
      })

      setOcrText(result.ocrText)
      setCandidates(result.candidates)

      if (result.best) {
        setBestMatch(result.best)
        // Auto-confirm immediately on high-confidence matches; let moderate matches be verified or tapped
        if (result.best.confidence >= 82 || result.candidates.length === 1) {
          onMedicineFound?.(result.best.medicine)
          onResult(result.best.medicine.name)
          onClose()
        }
      } else {
        setError(
          result.ocrText
            ? "Could not confidently match text on this label to a known medicine. Ensure the brand or generic composition name is sharp and retry."
            : "No readable text or barcode found in image. Move closer, reduce glare, and focus on the medicine name.",
        )
      }
    } catch (err) {
      console.error("Real OCR processing error:", err)
      setError("Failed to process image. Please try another photo.")
    } finally {
      setIsProcessing(false)
    }
  }

  const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ""
    if (file) {
      void processImage(file)
    }
  }

  const retryCapture = () => {
    if (capturedImage) URL.revokeObjectURL(capturedImage)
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
        {!capturedImage && !isProcessing && (
          <>
            <div className="text-center space-y-3">
              <p className="text-sm text-muted-foreground">
                Capture or upload a sharp photo of a blister strip, bottle label, or barcode
              </p>

              <Button onClick={handleCameraCapture} className="w-full">
                <Camera className="h-4 w-4 mr-2" />
                Open Camera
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
                <li>• Focus on the brand &amp; salt composition line (e.g. Dolo-650 / 650mg)</li>
                <li>• Tilt foil strips slightly to eliminate overhead flash glare</li>
                <li>• Vertical strips &amp; inverted foil text are corrected automatically</li>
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
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-xl border border-border">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={capturedImage} alt="Captured medicine" className="w-full max-h-56 object-contain bg-black" />
              <Badge className="absolute top-2 right-2 bg-muted text-foreground">Scanned</Badge>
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
            <Button onClick={retryCapture} size="sm" variant="outline" className="w-full">
              <RotateCcw className="h-3.5 w-3.5 mr-1.5" />
              Retry Photo
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

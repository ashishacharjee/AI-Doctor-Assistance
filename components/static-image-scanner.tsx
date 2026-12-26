"use client"

import type React from "react"
import { useEffect, useRef, useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Scan, ImageIcon, Loader2, CheckCircle, AlertTriangle, RotateCw } from "lucide-react"
import type { Medicine } from "@/lib/medicine-database"
import {
  loadFileToCanvas,
  rotateCanvas,
  scanMedicineFromCanvas,
  type ScoredMedicineMatch,
} from "@/lib/medicine-scanner"

interface StaticImageScannerProps {
  onMedicineFound: (medicine: Medicine) => void
  catalog?: Medicine[]
}

export default function StaticImageScanner({ onMedicineFound, catalog }: StaticImageScannerProps) {
  const [fileName, setFileName] = useState<string>("")
  const [status, setStatus] = useState<"idle" | "processing" | "success" | "error">("idle")
  const [statusText, setStatusText] = useState<string>("")
  const [preview, setPreview] = useState<string | null>(null)
  const [ocrText, setOcrText] = useState<string>("")
  const [candidates, setCandidates] = useState<ScoredMedicineMatch[]>([])
  const [activeId, setActiveId] = useState<string | null>(null)
  const [progress, setProgress] = useState<number>(0)

  const inputRef = useRef<HTMLInputElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const fileNameRef = useRef<string | undefined>(undefined)

  useEffect(() => {
    return () => {
      if (preview && preview.startsWith("blob:")) URL.revokeObjectURL(preview)
    }
  }, [preview])

  const scanCanvas = async (canvas: HTMLCanvasElement, hintName?: string) => {
    canvasRef.current = canvas
    setPreview(canvas.toDataURL("image/jpeg", 0.9))
    setStatus("processing")
    setStatusText("Scanning packaging with multi-pass OCR & barcode checks...")
    setProgress(10)
    setOcrText("")
    setCandidates([])
    setActiveId(null)

    try {
      const result = await scanMedicineFromCanvas(canvas, {
        catalog,
        fileNameHint: hintName,
        onProgress: (pct, msg) => {
          setProgress(pct)
          setStatusText(msg)
        },
      })

      setOcrText(result.ocrText || "(No readable text detected)")
      setCandidates(result.candidates)
      setProgress(100)

      if (result.best) {
        const best = result.best
        setStatus("success")
        setActiveId(best.medicine.id)
        setStatusText(
          `Matched ${best.medicine.name} (${best.confidence}% confidence via ${result.matchedVia || best.medicine.genericName})`,
        )
        onMedicineFound(best.medicine)
      } else {
        setStatus("error")
        setStatusText(
          result.ocrText
            ? "OCR read text from the image, but no medicine name or active salt matched confidently. Try Rotate 90° or focus closer on the brand name."
            : "Could not read text or barcode from this image. Try better lighting or Rotate 90°.",
        )
      }
    } catch (err) {
      console.error("Image scan error:", err)
      setStatus("error")
      setStatusText("Error processing image. Please try again or type the medicine name.")
    }
  }

  const onSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    fileNameRef.current = file.name
    setFileName(file.name)
    setStatus("processing")
    setStatusText("Decoding image...")
    try {
      const canvas = await loadFileToCanvas(file)
      await scanCanvas(canvas, file.name)
    } catch {
      setStatus("error")
      setStatusText("Could not decode image file. Try a standard JPG or PNG.")
    }
  }

  const handleRotateAndRescan = () => {
    if (!canvasRef.current || status === "processing") return
    const rotated = rotateCanvas(canvasRef.current, 90)
    void scanCanvas(rotated, fileNameRef.current)
  }

  return (
    <Card className="h-full border-border bg-surface/90 text-foreground backdrop-blur-md">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg">
          <ImageIcon className="h-5 w-5" />
          Upload Medicine Image (Multi-Pass OCR &amp; Barcode)
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center gap-2">
          <Input ref={inputRef} type="file" accept="image/*" onChange={onSelect} className="hidden" />
          <Button
            variant="outline"
            onClick={() => inputRef.current?.click()}
            className="flex-1"
            disabled={status === "processing"}
          >
            {status === "processing" ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Scanning Packaging...
              </>
            ) : (
              <>
                <Scan className="h-4 w-4 mr-2" />
                Choose Image to Scan
              </>
            )}
          </Button>
          {preview && status !== "processing" && (
            <Button variant="outline" size="icon" onClick={handleRotateAndRescan} title="Rotate 90° and Re-Scan" aria-label="Rotate 90° and Re-Scan">
              <RotateCw className="h-4 w-4" />
            </Button>
          )}
        </div>

        {fileName && <p className="text-xs text-muted-foreground">{fileName}</p>}

        {preview && (
          <div className="rounded-xl border border-border overflow-hidden bg-black">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={preview} alt="Upload preview" className="w-full max-h-64 object-contain" />
          </div>
        )}

        {status === "processing" && (
          <div className="space-y-2">
            <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
              <div
                className="bg-sky-500 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <p className="text-xs text-sky-600 dark:text-sky-400 flex items-center gap-2">
              <Loader2 className="h-3 w-3 animate-spin" />
              {statusText}
            </p>
          </div>
        )}

        {status === "success" && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-3 space-y-2">
            <div className="flex items-start gap-2">
              <CheckCircle className="h-4 w-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-sm text-emerald-800 dark:text-emerald-200">{statusText}</p>
            </div>
            {candidates.length > 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {candidates.slice(0, 4).map((cand) => (
                  <Button
                    key={cand.medicine.id}
                    size="sm"
                    variant={activeId === cand.medicine.id ? "default" : "outline"}
                    className="h-7 text-xs"
                    onClick={() => {
                      setActiveId(cand.medicine.id)
                      setStatusText(
                        `Selected ${cand.medicine.name} (${cand.confidence}% confidence)`,
                      )
                      onMedicineFound(cand.medicine)
                    }}
                  >
                    {cand.medicine.name} ({cand.medicine.strength}) • {cand.confidence}%
                  </Button>
                ))}
              </div>
            )}
          </div>
        )}

        {status === "error" && (
          <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="text-sm text-amber-900 dark:text-amber-200">{statusText}</p>
          </div>
        )}

        {ocrText && status !== "processing" && (
          <details className="text-xs text-muted-foreground">
            <summary className="cursor-pointer font-medium hover:text-foreground">
              Extracted packaging text
            </summary>
            <pre className="mt-2 max-h-28 overflow-auto whitespace-pre-wrap rounded-lg border border-border bg-muted/40 p-2 font-mono text-[11px]">
              {ocrText}
            </pre>
          </details>
        )}
      </CardContent>
    </Card>
  )
}

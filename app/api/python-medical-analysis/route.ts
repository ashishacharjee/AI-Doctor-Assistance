import { type NextRequest, NextResponse } from "next/server"
import { detectEmergency } from "@/lib/emergency-detector"
import { runOfflineClinicalTriage } from "@/lib/clinical-ai-engine"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const { symptoms } = body as { symptoms?: unknown }

    const symptomsText = Array.isArray(symptoms)
      ? symptoms.join(", ")
      : typeof symptoms === "string"
        ? symptoms
        : ""

    if (!symptomsText.trim()) {
      return NextResponse.json({ error: "Symptoms are required" }, { status: 400 })
    }

    const emergency = detectEmergency(symptomsText)
    const triage = runOfflineClinicalTriage({ symptoms: symptomsText })
    const top = triage.conditions[0]

    const analysis =
      emergency.level === "critical"
        ? {
            condition: "Medical Emergency",
            severity: "Critical",
            urgency: "Immediate",
            confidence: 0.96,
            recommendations: [
              "Call 102 (Ambulance) or 108 (Emergency Services) immediately",
              "Go to the nearest emergency room",
              "Do not delay medical care",
            ],
            red_flags: emergency.keywords,
          }
        : {
            condition: top?.name || "Mild Self-Limiting Symptoms",
            severity: triage.severity === "severe" ? "High" : triage.severity === "moderate" ? "Moderate" : "Mild",
            urgency: triage.severity === "severe" ? "Prompt Medical Evaluation" : triage.severity === "moderate" ? "Within 24–48 hours" : "Routine / Self-care",
            confidence: Number(((top?.probability ?? 65) / 100).toFixed(2)),
            recommendations: triage.recommendations,
            red_flags: emergency.keywords,
          }

    return NextResponse.json({ analysis })
  } catch (error) {
    console.error("Error in clinical analysis:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

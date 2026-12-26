import { type NextRequest, NextResponse } from "next/server"
import { runOfflineClinicalTriage } from "@/lib/clinical-ai-engine"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const raw = body?.symptoms
    const input = Array.isArray(raw) ? raw : typeof raw === "string" ? raw : ""

    if (!input || (Array.isArray(input) && input.length === 0) || (typeof input === "string" && !input.trim())) {
      return NextResponse.json({ error: "Symptoms are required" }, { status: 400 })
    }

    const rawSeverity = body?.severityHint
    const severityHint =
      rawSeverity === "mild" || rawSeverity === "moderate" || rawSeverity === "severe"
        ? rawSeverity
        : null

    const result = runOfflineClinicalTriage({
      symptoms: input,
      duration: typeof body?.duration === "string" ? body.duration : null,
      ageGroup: typeof body?.ageGroup === "string" ? body.ageGroup : null,
      severityHint,
    })

    return NextResponse.json(result, { status: 200 })
  } catch (error) {
    console.error("Error analyzing symptoms:", error)
    return NextResponse.json(
      {
        error:
          "Failed to analyze symptoms. Please consult a healthcare professional. For emergencies, call 102 or 108.",
      },
      { status: 500 },
    )
  }
}

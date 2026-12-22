import { type NextRequest, NextResponse } from "next/server"
import { spawn } from "child_process"
import path from "path"
import { detectEmergency } from "@/lib/emergency-detector"

function fallbackAnalysis(symptomsText: string) {
  const emergency = detectEmergency(symptomsText)
  if (emergency.level === "critical") {
    return {
      condition: "Medical Emergency",
      severity: "Critical",
      urgency: "Immediate",
      confidence: 0.95,
      recommendations: [
        "Call 102 (Ambulance) or 108 (Emergency Services) immediately",
        "Go to the nearest emergency room",
        "Do not delay medical care",
      ],
      red_flags: emergency.keywords,
    }
  }

  const lower = symptomsText.toLowerCase()
  const isModerate =
    emergency.level === "warning" ||
    /fever|vomiting|diarrhea|migraine|infection|breathing|asthma|persistent/.test(lower)

  return {
    condition: isModerate ? "Symptom Pattern Requiring Medical Evaluation" : "Mild Self-Limiting Symptoms",
    severity: isModerate ? "Moderate" : "Mild",
    urgency: isModerate ? "Within 24–48 hours" : "Routine / Self-care",
    confidence: 0.72,
    recommendations: [
      "Stay hydrated and get adequate rest",
      "Monitor temperature and symptom progression",
      "Consult a qualified physician if symptoms persist or worsen",
    ],
    red_flags: emergency.keywords,
  }
}

let pythonUnavailable = false

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}))
    const { symptoms, patientContext } = body as { symptoms?: unknown; patientContext?: unknown }

    const symptomsText = Array.isArray(symptoms)
      ? symptoms.join(", ")
      : typeof symptoms === "string"
        ? symptoms
        : ""

    if (!symptomsText.trim()) {
      return NextResponse.json({ error: "Symptoms are required" }, { status: 400 })
    }

    const pythonScript = path.join(process.cwd(), "scripts", "medical-ai-service.py")
    const command = process.platform === "win32" ? "python" : "python3"

    const pyResult = pythonUnavailable
      ? null
      : await new Promise<Record<string, unknown> | null>((resolve) => {
          let settled = false
          const finish = (val: Record<string, unknown> | null, markUnavailable = false) => {
            if (settled) return
            settled = true
            if (markUnavailable) pythonUnavailable = true
            clearTimeout(timer)
            resolve(val)
          }
          const timer = setTimeout(() => {
            try {
              pyProcess?.kill()
            } catch {}
            finish(null, true)
          }, 900)
          let pyProcess: ReturnType<typeof spawn> | null = null
          try {
            const py = spawn(command, [pythonScript])
            pyProcess = py
            let dataString = ""
            py.on("error", () => finish(null, true))
            py.stdout.on("data", (d) => {
              dataString += d.toString()
            })
            py.on("close", (code) => {
              if (code !== 0 || !dataString.trim()) return finish(null, true)
              try {
                finish(JSON.parse(dataString), false)
              } catch {
                finish(null, false)
              }
            })
            py.stdin.write(JSON.stringify({ symptoms: symptomsText, patientContext }))
            py.stdin.end()
          } catch {
            finish(null, true)
          }
        })

    const analysis = pyResult ?? fallbackAnalysis(symptomsText)
    return NextResponse.json({ analysis })
  } catch (error) {
    console.error("Error in Python medical analysis:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

import { type NextRequest, NextResponse } from "next/server"
import { spawn } from "child_process"
import path from "path"

interface RiskInput {
  age?: number
  bmi?: number
  bp_systolic?: number
  bp_diastolic?: number
  cholesterol?: number
  smoking?: boolean
  diabetes?: boolean
  family_history?: string[]
  current_medications?: string[]
}

const DRUG_INTERACTIONS = [
  {
    pair: ["aspirin", "warfarin"],
    interaction_type: "Anticoagulant",
    severity: "High",
    description: "Increased bleeding risk when Aspirin is combined with Warfarin.",
  },
  {
    pair: ["aspirin", "ibuprofen"],
    interaction_type: "NSAID Overlap",
    severity: "Medium",
    description: "Combined NSAIDs increase gastrointestinal irritation and may reduce Aspirin cardioprotection.",
  },
  {
    pair: ["metformin", "alcohol"],
    interaction_type: "Metabolic",
    severity: "Medium",
    description: "Increased risk of lactic acidosis.",
  },
  {
    pair: ["paracetamol", "alcohol"],
    interaction_type: "Hepatotoxic",
    severity: "Medium",
    description: "Elevated risk of liver strain or hepatotoxicity.",
  },
  {
    pair: ["ibuprofen", "enalapril"],
    interaction_type: "Renal",
    severity: "Medium",
    description: "NSAIDs can blunt blood-pressure control and affect kidney filtration with ACE inhibitors.",
  },
  {
    pair: ["ibuprofen", "losartan"],
    interaction_type: "Renal",
    severity: "Medium",
    description: "Concurrent NSAID and ARB use may reduce antihypertensive efficacy and strain renal function.",
  },
  {
    pair: ["digoxin", "furosemide"],
    interaction_type: "Electrolyte",
    severity: "High",
    description: "Loop diuretics can lower potassium and trigger digitalis toxicity.",
  },
]

function computeAssessmentInTS(patientData: RiskInput) {
  const age = Number.isFinite(Number(patientData.age)) ? Math.min(120, Math.max(1, Number(patientData.age))) : 30
  const bmi = Number.isFinite(Number(patientData.bmi)) ? Math.min(80, Math.max(10, Number(patientData.bmi))) : 25
  const bp_systolic = Number.isFinite(Number(patientData.bp_systolic)) ? Math.min(260, Math.max(60, Number(patientData.bp_systolic))) : 120
  const bp_diastolic = Number.isFinite(Number(patientData.bp_diastolic)) ? Math.min(160, Math.max(40, Number(patientData.bp_diastolic))) : 80
  const cholesterol = Number.isFinite(Number(patientData.cholesterol)) ? Math.min(600, Math.max(80, Number(patientData.cholesterol))) : 200
  const smoking = Boolean(patientData.smoking)
  const diabetes = Boolean(patientData.diabetes)
  const family_history = Array.isArray(patientData.family_history) ? patientData.family_history.map(String) : []
  const current_medications = Array.isArray(patientData.current_medications) ? patientData.current_medications.map(String) : []

  const age_risk = age > 20 ? Math.min(((age - 20) / 60) * 100, 100) : 0
  const bmi_risk = bmi > 30 ? 40 : bmi > 25 ? 20 : bmi < 18.5 ? 15 : 0
  const bp_risk = bp_systolic > 140 || bp_diastolic > 90 ? 50 : bp_systolic > 130 || bp_diastolic > 85 ? 25 : 0
  const cholesterol_risk = cholesterol > 200 ? Math.min(((cholesterol - 200) / 100) * 30, 100) : 0
  const lifestyle_risk = (smoking ? 30 : 0) + (diabetes ? 25 : 0)
  const family_history_risk = Math.min(family_history.length * 10, 100)

  const total_risk =
    age_risk * 0.2 +
    bmi_risk * 0.15 +
    bp_risk * 0.25 +
    cholesterol_risk * 0.15 +
    lifestyle_risk * 0.15 +
    family_history_risk * 0.1

  let risk_level = "Low"
  if (total_risk > 70) risk_level = "Very High"
  else if (total_risk > 50) risk_level = "High"
  else if (total_risk > 30) risk_level = "Moderate"

  const recommendations: string[] = []
  if (total_risk > 50) {
    recommendations.push("Consult with a healthcare provider promptly")
    recommendations.push("Consider comprehensive cardiovascular & metabolic screening")
  }
  if (bmi > 25) recommendations.push("Focus on gradual weight management through balanced nutrition and activity")
  if (bp_systolic > 130 || bp_diastolic > 85) recommendations.push("Monitor blood pressure regularly and reduce sodium intake")
  if (cholesterol > 200) recommendations.push("Adopt a heart-healthy diet lower in saturated and trans fats")
  if (smoking) recommendations.push("Smoking cessation dramatically lowers cardiovascular risk within months")
  if (diabetes) recommendations.push("Track fasting blood glucose and HbA1c with your physician")
  if (age > 40) recommendations.push("Schedule regular annual preventive health checkups")

  recommendations.push(
    "Aim for at least 150 minutes of moderate physical activity per week",
    "Eat a balanced diet rich in vegetables, whole grains, and lean proteins",
    "Maintain 7–9 hours of quality sleep and manage daily stress",
  )

  const medsLower = current_medications.map((m) => m.toLowerCase().trim())
  const drug_interactions = DRUG_INTERACTIONS.filter(({ pair }) =>
    pair.every((needle) => medsLower.some((m) => m.includes(needle))),
  ).map((d) => ({
    drug1: d.pair[0],
    drug2: d.pair[1],
    interaction_type: d.interaction_type,
    severity: d.severity,
    description: d.description,
  }))

  return {
    patient_id: "self-assessment",
    report_date: new Date().toISOString(),
    risk_assessment: {
      total_risk_score: Number(total_risk.toFixed(2)),
      risk_level,
      risk_factors: {
        age_risk: Number(age_risk.toFixed(2)),
        bmi_risk: Number(bmi_risk.toFixed(2)),
        blood_pressure_risk: Number(bp_risk.toFixed(2)),
        cholesterol_risk: Number(cholesterol_risk.toFixed(2)),
        lifestyle_risk: Number(lifestyle_risk.toFixed(2)),
        family_history_risk: Number(family_history_risk.toFixed(2)),
      },
      recommendations,
    },
    drug_interactions,
  }
}

let pythonUnavailable = false

export async function POST(request: NextRequest) {
  try {
    const patientData = await request.json().catch(() => null)

    if (!patientData || typeof patientData !== "object") {
      return NextResponse.json({ error: "Patient data is required" }, { status: 400 })
    }

    // Attempt Python processor first if available, with fast deterministic TypeScript fallback
    const pythonScript = path.join(process.cwd(), "scripts", "medical-data-processor.py")
    const command = process.platform === "win32" ? "python" : "python3"

    const pythonResult = pythonUnavailable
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
                const parsed = JSON.parse(dataString)
                if (parsed?.risk_assessment) finish(parsed, false)
                else finish(null, false)
              } catch {
                finish(null, false)
              }
            })
            py.stdin.write(JSON.stringify(patientData))
            py.stdin.end()
          } catch {
            finish(null, true)
          }
        })

    const assessment = pythonResult ?? computeAssessmentInTS(patientData as RiskInput)
    return NextResponse.json({ assessment })
  } catch (error) {
    console.error("Error in health risk assessment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

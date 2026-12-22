import { detectEmergency } from "@/lib/emergency-detector"
import { searchMedicines } from "@/lib/medicine-database"

export type SymptomProfile = {
  conditions: readonly string[]
  severity: readonly ("Mild" | "Moderate" | "Severe")[]
  weights?: readonly number[]
}

export const SYMPTOM_DATABASE: Record<string, SymptomProfile> = {
  cough: {
    conditions: ["Common Cold", "Bronchitis", "Pneumonia", "Asthma", "Allergy"],
    severity: ["Mild", "Moderate", "Severe", "Moderate", "Mild"],
  },
  "runny nose": {
    conditions: ["Common Cold", "Allergic Rhinitis", "Sinusitis"],
    severity: ["Mild", "Mild", "Moderate"],
  },
  "sore throat": {
    conditions: ["Viral Pharyngitis", "Strep Throat", "Tonsillitis"],
    severity: ["Mild", "Moderate", "Moderate"],
  },
  "shortness of breath": {
    conditions: ["Asthma", "Pneumonia", "Heart Disease", "Anxiety", "COPD"],
    severity: ["Moderate", "Severe", "Severe", "Mild", "Severe"],
  },
  sneezing: {
    conditions: ["Allergic Rhinitis", "Common Cold"],
    severity: ["Mild", "Mild"],
  },
  wheezing: {
    conditions: ["Asthma", "Bronchitis", "COPD"],
    severity: ["Moderate", "Moderate", "Severe"],
  },
  "stomach pain": {
    conditions: ["Gastritis", "Food Poisoning", "Appendicitis", "IBS", "Ulcer"],
    severity: ["Moderate", "Moderate", "Severe", "Mild", "Moderate"],
  },
  nausea: {
    conditions: ["Food Poisoning", "Gastroenteritis", "Migraine", "Acid Reflux"],
    severity: ["Moderate", "Moderate", "Moderate", "Mild"],
  },
  diarrhea: {
    conditions: ["Gastroenteritis", "Food Poisoning", "IBS", "Infection"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate"],
  },
  vomiting: {
    conditions: ["Food Poisoning", "Gastroenteritis", "Migraine", "Appendicitis"],
    severity: ["Moderate", "Moderate", "Moderate", "Severe"],
  },
  heartburn: {
    conditions: ["Acid Reflux", "GERD", "Gastritis"],
    severity: ["Mild", "Moderate", "Moderate"],
  },
  bloating: {
    conditions: ["IBS", "Gastritis", "Acid Reflux"],
    severity: ["Mild", "Mild", "Mild"],
  },
  constipation: {
    conditions: ["IBS", "Dehydration", "Dietary Issue"],
    severity: ["Mild", "Mild", "Mild"],
  },
  headache: {
    conditions: ["Tension Headache", "Migraine", "Sinusitis", "Hypertension", "Dehydration"],
    severity: ["Mild", "Moderate", "Moderate", "Moderate", "Mild"],
  },
  dizziness: {
    conditions: ["Vertigo", "Low Blood Pressure", "Dehydration", "Ear Infection", "Anemia"],
    severity: ["Moderate", "Mild", "Mild", "Moderate", "Mild"],
  },
  fatigue: {
    conditions: ["Anemia", "Thyroid Disorder", "Viral Infection", "Sleep Disorder"],
    severity: ["Moderate", "Moderate", "Mild", "Mild"],
  },
  insomnia: {
    conditions: ["Anxiety", "Sleep Disorder", "Stress", "Hyperthyroidism"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate"],
  },
  anxiety: {
    conditions: ["Anxiety", "Panic Attack", "Hyperthyroidism"],
    severity: ["Moderate", "Severe", "Moderate"],
  },
  "joint pain": {
    conditions: ["Arthritis", "Rheumatoid Arthritis", "Gout", "Injury"],
    severity: ["Moderate", "Severe", "Severe", "Moderate"],
  },
  "back pain": {
    conditions: ["Muscle Strain", "Sciatica", "Arthritis", "Kidney Stones"],
    severity: ["Mild", "Moderate", "Moderate", "Severe"],
  },
  "muscle pain": {
    conditions: ["Muscle Strain", "Viral Infection", "Flu", "Vitamin D Deficiency"],
    severity: ["Mild", "Mild", "Moderate", "Mild"],
  },
  swelling: {
    conditions: ["Injury", "Arthritis", "Fluid Retention"],
    severity: ["Mild", "Moderate", "Mild"],
  },
  rash: {
    conditions: ["Allergic Reaction", "Eczema", "Contact Dermatitis", "Fungal Infection"],
    severity: ["Moderate", "Mild", "Mild", "Mild"],
  },
  itching: {
    conditions: ["Allergic Reaction", "Dry Skin", "Eczema", "Fungal Infection"],
    severity: ["Moderate", "Mild", "Mild", "Mild"],
  },
  acne: {
    conditions: ["Hormonal Imbalance", "Bacterial Infection"],
    severity: ["Mild", "Mild"],
  },
  "chest pain": {
    conditions: ["Heart Attack", "Angina", "Acid Reflux", "Muscle Strain"],
    severity: ["Severe", "Severe", "Mild", "Mild"],
  },
  palpitations: {
    conditions: ["Anxiety", "Arrhythmia", "Hyperthyroidism", "Anemia"],
    severity: ["Mild", "Moderate", "Moderate", "Moderate"],
  },
  "ear pain": {
    conditions: ["Ear Infection", "Wax Buildup", "Sinusitis"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  "eye redness": {
    conditions: ["Conjunctivitis", "Allergic Reaction", "Eye Infection"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  toothache: {
    conditions: ["Dental Cavity", "Gum Infection", "Sinusitis"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  fever: {
    conditions: ["Viral Infection", "Flu", "COVID-19", "Bacterial Infection", "UTI"],
    severity: ["Moderate", "Moderate", "Moderate", "Moderate", "Moderate"],
  },
  chills: {
    conditions: ["Flu", "Bacterial Infection", "Malaria", "UTI"],
    severity: ["Moderate", "Moderate", "Severe", "Moderate"],
  },
  "weight loss": {
    conditions: ["Hyperthyroidism", "Diabetes", "Nutritional Deficiency"],
    severity: ["Moderate", "Moderate", "Mild"],
  },
  "painful urination": {
    conditions: ["UTI", "Kidney Stones"],
    severity: ["Moderate", "Severe"],
  },
  "loss of smell": {
    conditions: ["COVID-19", "Sinusitis", "Common Cold"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  "loss of taste": {
    conditions: ["COVID-19", "Sinusitis", "Common Cold"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  "night sweats": {
    conditions: ["Tuberculosis", "Hyperthyroidism", "Anxiety"],
    severity: ["Severe", "Moderate", "Mild"],
  },
  "excessive thirst": {
    conditions: ["Diabetes", "Dehydration"],
    severity: ["Moderate", "Moderate"],
  },
  "frequent urination": {
    conditions: ["UTI", "Diabetes"],
    severity: ["Moderate", "Moderate"],
  },
  "blurred vision": {
    conditions: ["Diabetes", "Hypertension", "Migraine"],
    severity: ["Severe", "Moderate", "Moderate"],
  },
  numbness: {
    conditions: ["Vitamin B12 Deficiency", "Nerve Damage", "Diabetes", "Stroke"],
    severity: ["Moderate", "Moderate", "Moderate", "Severe"],
  },
  tingling: {
    conditions: ["Vitamin B12 Deficiency", "Nerve Damage", "Anxiety"],
    severity: ["Moderate", "Moderate", "Mild"],
  },
  "stiff neck": {
    conditions: ["Muscle Strain", "Meningitis", "Tension Headache"],
    severity: ["Mild", "Severe", "Moderate"],
  },
  "difficulty swallowing": {
    conditions: ["Viral Pharyngitis", "Strep Throat", "GERD", "Tonsillitis"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate"],
  },
  "dry mouth": {
    conditions: ["Dehydration", "Anxiety", "Diabetes"],
    severity: ["Mild", "Mild", "Moderate"],
  },
}

const SYMPTOM_SYNONYMS: Record<string, string> = {
  pyrexia: "fever",
  temperature: "fever",
  "high temp": "fever",
  migraine: "headache",
  "head ache": "headache",
  "throat pain": "sore throat",
  "burning urination": "painful urination",
  dysuria: "painful urination",
  "loose motion": "diarrhea",
  "loose motions": "diarrhea",
  "loose stools": "diarrhea",
  "tummy ache": "stomach pain",
  "abdominal pain": "stomach pain",
  acidity: "heartburn",
  gas: "bloating",
  tired: "fatigue",
  tiredness: "fatigue",
  weakness: "fatigue",
  breathless: "shortness of breath",
  "difficulty breathing": "shortness of breath",
  vertigo: "dizziness",
  giddy: "dizziness",
  cold: "runny nose",
  allergies: "sneezing",
  allergy: "rash",
  hives: "rash",
  sleeplessness: "insomnia",
}

const CONDITION_MEDICINES: Record<string, string[]> = {
  "Common Cold": ["Paracetamol", "Cetirizine", "Loratadine"],
  Bronchitis: ["Azithromycin", "Asthalin", "Paracetamol"],
  Pneumonia: ["Amoxicillin + Clavulanate", "Paracetamol"],
  Asthma: ["Asthalin", "Montelukast"],
  "Allergic Rhinitis": ["Cetirizine", "Levocetirizine", "Loratadine"],
  Sinusitis: ["Paracetamol", "Cetirizine", "Amoxicillin"],
  "Viral Pharyngitis": ["Paracetamol", "Salt Water Gargle"],
  "Strep Throat": ["Amoxicillin", "Azithromycin", "Paracetamol"],
  Tonsillitis: ["Amoxicillin + Clavulanate", "Paracetamol"],
  Gastritis: ["Pantoprazole", "Omeprazole", "Sucralfate", "Gelusil"],
  "Food Poisoning": ["Electral ORS", "Domperidone", "Loperamide"],
  IBS: ["Loperamide", "Domperidone"],
  Gastroenteritis: ["Electral ORS", "Paracetamol"],
  "Acid Reflux": ["Pan-D", "Pantoprazole", "Omeprazole", "Digene"],
  GERD: ["Pan-D", "Pantoprazole", "Sucralfate"],
  Ulcer: ["Omeprazole", "Sucralfate", "Pantoprazole"],
  "Tension Headache": ["Paracetamol", "Ibuprofen"],
  Migraine: ["Paracetamol", "Ibuprofen", "Naproxen"],
  Hypertension: ["Amlodipine", "Losartan"],
  Anemia: ["Iron Supplements", "Vitamin B Complex", "Folic Acid"],
  Arthritis: ["Ibuprofen", "Diclofenac", "Paracetamol"],
  "Heart Attack": ["Aspirin"],
  "Viral Infection": ["Paracetamol", "Vitamin C", "Zinc"],
  Flu: ["Paracetamol", "Vitamin C", "Electral ORS"],
  "Allergic Reaction": ["Cetirizine", "Loratadine", "Levocetirizine"],
  Eczema: ["Moisturizer", "Cetirizine"],
  "Fungal Infection": ["Clotrimazole", "Ketoconazole", "Fluconazole"],
  "Ear Infection": ["Paracetamol", "Amoxicillin"],
  Conjunctivitis: ["Moxifloxacin Eye Drops", "Refresh Tears"],
  "Dental Cavity": ["Ibuprofen", "Paracetamol"],
  UTI: ["Ciprofloxacin", "Cefixime"],
  Anxiety: ["Counseling"],
  Diabetes: ["Metformin", "Glimepiride"],
  "Thyroid Disorder": ["Levothyroxine"],
  "Vitamin D Deficiency": ["Vitamin D3", "Calcium"],
  "COVID-19": ["Paracetamol", "Vitamin C", "Zinc"],
  Tuberculosis: ["Consult Doctor"],
  Dehydration: ["Electral ORS"],
  "Vitamin B12 Deficiency": ["Neurobion Forte"],
  "Nerve Damage": ["Neurobion Forte"],
  Stroke: ["Consult Neurologist"],
  Meningitis: ["Seek Urgent Care"],
  Hypothyroidism: ["Thyrox 50"],
  Hyperthyroidism: ["Consult Doctor"],
  "Muscle Strain": ["Volini", "Ibuprofen", "Paracetamol"],
  Sciatica: ["Ibuprofen", "Paracetamol"],
  "Kidney Stones": ["Consult Urologist"],
  Stress: ["Counseling", "Meditation"],
  "Sleep Disorder": ["Counseling"],
}

const CONDITION_DESCRIPTIONS: Record<string, string> = {
  "Common Cold": "Upper respiratory viral infection causing congestion, mild fever, and throat irritation.",
  Bronchitis: "Airway inflammation producing persistent cough, mucus, and chest fatigue.",
  Pneumonia: "Lung air-sac infection requiring clinical examination, imaging, and targeted antimicrobials.",
  Asthma: "Reactive airway constriction triggered by allergens, exercise, or respiratory infections.",
  "Allergic Rhinitis": "Histamine-mediated nasal irritation causing sneezing and watery congestion.",
  Sinusitis: "Fluid build-up and pressure across the frontal or maxillary sinuses.",
  "Viral Pharyngitis": "Soreness and inflammation of the pharynx, commonly relieved with supportive hydration.",
  "Strep Throat": "Bacterial throat inflammation that may benefit from a physician-prescribed antibiotic course.",
  Gastritis: "Stomach lining inflammation associated with epigastric burning, bloating, or nausea.",
  "Food Poisoning": "Acute GI irritation from contaminated food; maintaining oral hydration is highest priority.",
  Gastroenteritis: "Stomach and intestinal inflammation marked by cramps, nausea, and loose stools.",
  "Acid Reflux": "Backward flow of stomach acid into the esophagus causing heartburn after meals.",
  GERD: "Recurrent gastroesophageal reflux requiring meal timing changes and acid-suppression therapy.",
  "Tension Headache": "Bilateral dull aching around the temples or neck caused by strain, dehydration, or fatigue.",
  Migraine: "Pulsating headache frequently accompanied by nausea, fatigue, or sensory sensitivity.",
  Anemia: "Reduced red blood cell or hemoglobin oxygen capacity, leading to fatigue and dizziness.",
  "Viral Infection": "Systemic immune response to a seasonal virus, typically improving within 3–5 days.",
  Flu: "Influenza infection marked by abrupt fever, chills, body aches, and fatigue.",
  "COVID-19": "SARS-CoV-2 respiratory infection; smell/taste changes with fever warrant isolation and testing.",
  Dehydration: "Fluid and electrolyte depletion triggering dizziness, dry mouth, and lightheadedness.",
  UTI: "Bacterial urinary tract irritation presenting with burning pain or frequency.",
  "Vitamin B12 Deficiency": "Nerve and blood cell nutrient depletion causing paresthesia, fatigue, or dizziness.",
}

// Combinatorial clinical priors: reward clinically correlated pairs
const COMBINATION_BOOSTS: Array<{
  requiresAll: string[]
  condition: string
  boost: number
}> = [
  { requiresAll: ["fever", "loss of smell"], condition: "COVID-19", boost: 32 },
  { requiresAll: ["fever", "loss of taste"], condition: "COVID-19", boost: 30 },
  { requiresAll: ["fever", "cough", "chills"], condition: "Flu", boost: 26 },
  { requiresAll: ["headache", "nausea"], condition: "Migraine", boost: 24 },
  { requiresAll: ["fatigue", "dizziness"], condition: "Anemia", boost: 28 },
  { requiresAll: ["heartburn", "stomach pain"], condition: "GERD", boost: 24 },
  { requiresAll: ["nausea", "vomiting", "diarrhea"], condition: "Gastroenteritis", boost: 26 },
  { requiresAll: ["excessive thirst", "frequent urination"], condition: "Diabetes", boost: 28 },
  { requiresAll: ["painful urination", "frequent urination"], condition: "UTI", boost: 28 },
  { requiresAll: ["wheezing", "shortness of breath"], condition: "Asthma", boost: 28 },
  { requiresAll: ["stiff neck", "fever"], condition: "Meningitis", boost: 34 },
]

export interface AnalyzeClinicalInput {
  symptoms: string | string[]
  duration?: string | null
  ageGroup?: string | null
}

export interface ClinicalConditionResult {
  name: string
  probability: number
  description: string
  severity: "mild" | "moderate" | "severe"
  medicines: string[]
}

export interface AnalyzeClinicalResponse {
  conditions: ClinicalConditionResult[]
  recommendations: string[]
  severity: "mild" | "moderate" | "severe"
  disclaimer: string
  aiStatus: string
  emergencyLevel: "none" | "warning" | "critical"
}

export function normalizeSymptomInput(raw: string | string[]): string[] {
  const joined = Array.isArray(raw) ? raw.join(", ") : raw
  const chunks = joined
    .toLowerCase()
    .split(/[,\n;]+|\band\b/g)
    .map((s) => s.trim())
    .filter(Boolean)

  const expanded = new Set<string>()
  for (const chunk of chunks) {
    expanded.add(chunk)
    for (const [alias, canonical] of Object.entries(SYMPTOM_SYNONYMS)) {
      if (chunk.includes(alias)) expanded.add(canonical)
    }
    for (const key of Object.keys(SYMPTOM_DATABASE)) {
      if (chunk.includes(key)) expanded.add(key)
    }
  }
  return Array.from(expanded)
}

export function runOfflineClinicalTriage(input: AnalyzeClinicalInput): AnalyzeClinicalResponse {
  const normalized = normalizeSymptomInput(input.symptoms)
  const rawText = Array.isArray(input.symptoms) ? input.symptoms.join(", ") : input.symptoms
  const emergency = detectEmergency(rawText)

  const scoreMap = new Map<
    string,
    {
      name: string
      score: number
      severity: "Mild" | "Moderate" | "Severe"
      hits: number
    }
  >()

  for (const sym of normalized) {
    for (const [key, profile] of Object.entries(SYMPTOM_DATABASE)) {
      if (sym === key || sym.includes(key)) {
        profile.conditions.forEach((cond, idx) => {
          const basePoints = idx === 0 ? 32 : idx === 1 ? 24 : 18
          const sev = profile.severity[idx] ?? "Moderate"
          const prev = scoreMap.get(cond)
          if (!prev) {
            scoreMap.set(cond, { name: cond, score: basePoints, severity: sev, hits: 1 })
          } else {
            prev.score += basePoints
            prev.hits += 1
            if (sev === "Severe" || (sev === "Moderate" && prev.severity === "Mild")) {
              prev.severity = sev
            }
          }
        })
      }
    }
  }

  for (const rule of COMBINATION_BOOSTS) {
    if (rule.requiresAll.every((k) => normalized.some((s) => s.includes(k)))) {
      const target = scoreMap.get(rule.condition)
      if (target) target.score += rule.boost
      else scoreMap.set(rule.condition, { name: rule.condition, score: 42 + rule.boost, severity: "Moderate", hits: 2 })
    }
  }

  // Adjust priority by patient duration & age group
  const isProlonged = input.duration === "4-7-days" || input.duration === "over-week"
  const isPediatric = input.ageGroup === "pediatric"
  const isSenior = input.ageGroup === "senior"

  const ranked = Array.from(scoreMap.values())
    .sort((a, b) => b.score - a.score || b.hits - a.hits)
    .slice(0, 4)

  const conditions: ClinicalConditionResult[] =
    ranked.length > 0
      ? ranked.map((c) => {
          let meds = [...(CONDITION_MEDICINES[c.name] || [])]
          if (isPediatric) {
            meds = meds.filter((m) => !/aspirin|disprin|ibuprofen/i.test(m))
            if (!meds.includes("Electral ORS") && /fever|flu|cold|gastro/i.test(c.name)) {
              meds.push("Electral ORS")
            }
          }
          const severity =
            (isSenior || isProlonged) && c.severity === "Mild" ? "moderate" : c.severity.toLowerCase()
          return {
            name: c.name,
            probability: Math.min(92, Math.max(38, c.score)),
            description:
              CONDITION_DESCRIPTIONS[c.name] ||
              `${c.name} pattern detected from your symptom cluster; confirm with a qualified clinician.`,
            severity: severity as "mild" | "moderate" | "severe",
            medicines: meds,
          }
        })
      : [
          {
            name: "Non-Specific Malaise / Early Viral Syndrome",
            probability: 58,
            description: "Your symptoms suggest a mild or early-stage complaint that warrants hydration, rest, and monitoring.",
            severity: isProlonged || isSenior ? "moderate" : "mild",
            medicines: isPediatric ? ["Electral ORS"] : ["Paracetamol", "Electral ORS"],
          },
        ]

  const sevRank = { mild: 1, moderate: 2, severe: 3 } as const
  let overallSeverity: "mild" | "moderate" | "severe" = conditions.reduce(
    (worst, c) => (sevRank[c.severity] > sevRank[worst] ? c.severity : worst),
    "mild" as "mild" | "moderate" | "severe",
  )
  if (emergency.level === "critical") overallSeverity = "severe"

  const recs = new Set<string>()
  if (emergency.level === "critical") {
    recs.add("Red-flag symptoms detected: call 102 (Ambulance) or 108 (Emergency Services) immediately")
  }
  if (isPediatric) {
    recs.add("Pediatric safety: avoid Aspirin in under-18s and confirm weight-based dosing with a pediatrician")
  }
  if (isSenior) {
    recs.add("Senior caution: avoid overlapping NSAIDs if you have hypertension, diabetes, or kidney disease")
  }
  if (isProlonged) {
    recs.add("Symptoms lasting 4+ days benefit from an in-person clinical exam and baseline lab check")
  }
  recs.add("Maintain adequate fluids (water or Electral ORS) and monitor temperature & vitals")
  recs.add("Schedule a specialist review on our Doctors page if symptoms worsen over the next 24–48 hours")

  return {
    conditions,
    recommendations: Array.from(recs),
    severity: overallSeverity,
    disclaimer:
      "Generated by AI Doctor Assistance Clinical Engine for informational triage only — always confirm with a qualified clinician. Emergencies: 102 / 108.",
    aiStatus: "Offline Clinical Intelligence Engine (Zero-API Local Reasoning Active)",
    emergencyLevel: emergency.level,
  }
}

export type ChatHistoryTurn = {
  type?: string
  role?: string
  content?: string
}

export function generateOfflineDoctorChat(
  message: string,
  history: ChatHistoryTurn[] = [],
): { response: string; followUps: string[]; aiStatus: string } {
  const clean = message.trim()
  const lower = clean.toLowerCase()
  // Only carry prior user turns (never assistant greeting/menu text) into contextual matching
  const historyText = history
    .filter((h) => h.role !== "assistant" && h.type !== "bot")
    .slice(-4)
    .map((h) => h.content || "")
    .join(" ")
    .toLowerCase()
  const hasExplicitSymptomInCurrent =
    /\b(fever|temp|temperature|cough|cold|chills|ache|pain|headache|migraine|nausea|vomit|diarrhea|rash|itch|dizzy|fatigue|sore throat|breath|chest|ear|eye)\b/.test(
      lower,
    )
  const topicSource = hasExplicitSymptomInCurrent ? lower : `${historyText} ${lower}`
  const combined = hasExplicitSymptomInCurrent ? `${lower} ${historyText}`.trim() : `${historyText} ${lower}`.trim()

  const emergency = detectEmergency(clean)
  if (emergency.level === "critical") {
    return {
      response: [
        "🚨 **Urgent Emergency Guidance**",
        "",
        "You mentioned red-flag symptoms that require immediate medical evaluation:",
        "- Call **102** (Ambulance) or **108** (Emergency Services) immediately.",
        "- Sit upright or rest comfortably; do **not** drive yourself to the hospital.",
        "- For sudden chest discomfort without aspirin allergy, emergency responders often advise keeping aspirin nearby while awaiting medical care.",
        "",
        "Please seek urgent emergency evaluation right now.",
      ].join("\n"),
      followUps: ["Find nearest emergency hospitals", "Are there anyone nearby to help you?", "Show emergency contacts 102 / 108"],
      aiStatus: "Offline Clinical Intelligence Engine",
    }
  }

  // Contextual topic matching (respecting prior conversation history!)
  const matchedMedicines = searchMedicines(clean).slice(0, 3)

  if (/\bdiabetes|sugar|glucose|metformin|insulin\b/.test(topicSource)) {
    return {
      response: [
        "🩺 **Blood Sugar & Diabetes Guidance**",
        "",
        "**Differential Focus:** Glycemic fluctuation (hypoglycemia vs. hyperglycemia).",
        "- **If reading < 70 mg/dL:** Take 15g fast carbs immediately (3 tsp sugar, Glucon-D, or half glass fruit juice) and recheck in 15 minutes.",
        "- **If reading > 250 mg/dL:** Hydrate with plain water, continue prescribed Metformin/Glimepiride or Insulin as directed, and check ketones if nauseous.",
        "",
        "**Follow-up:** What was your latest glucometer reading, and was it fasting or post-meal?",
      ].join("\n"),
      followUps: ["My fasting sugar is 190", "I feel shaky and dizzy", "What should I eat right now?"],
      aiStatus: "Offline Clinical Intelligence Engine",
    }
  }

  if (/\bblood pressure|bp\b|hypertension|amlodipine|telma\b/.test(topicSource)) {
    return {
      response: [
        "❤️ **Blood Pressure Assessment**",
        "",
        "- Rest quietly for 10 minutes before taking a repeat reading with cuff at heart level.",
        "- **Do not double-dose or abruptly stop** regular antihypertensives (e.g., Amlodipine, Telmisartan/Losartan) without clinician guidance.",
        "- **Seek 102/108 care** if systolic BP exceeds 180/120 with headache, vision blur, chest pain, or unilateral numbness.",
        "",
        "**Follow-up:** What is your latest systolic/diastolic reading, and do you have a headache or dizziness?",
      ].join("\n"),
      followUps: ["BP is 150/95 with mild headache", "Safe pain reliever with high BP?", "Book Cardiologist"],
      aiStatus: "Offline Clinical Intelligence Engine",
    }
  }

  if (/\bmental|anxiety|stress|panic|depress|sad|suicide\b/.test(topicSource)) {
    return {
      response: [
        "🧠 **Calm Support & Mental Wellness**",
        "",
        "- **Grounding Technique:** Try **4-7-8 breathing** (inhale 4s, hold 7s, slow exhale 8s) and name 5 things you see around you.",
        "- **Free 24/7 Support (India):** **Kiran Helpline 1800-599-0019** or Tele-MANAS **14416**.",
        "- Adequate hydration, limiting late caffeine, and consulting a licensed counselor or psychiatrist can help stabilize sleep and anxiety.",
        "",
        "**Follow-up:** Is this affecting your sleep right now, or did something trigger it today?",
      ].join("\n"),
      followUps: ["Tips to calm racing heart", "Unable to sleep properly", "Show 24/7 helpline numbers"],
      aiStatus: "Offline Clinical Intelligence Engine",
    }
  }

  // General intelligent multi-symptom analysis driven directly by runOfflineClinicalTriage!
  const triage = runOfflineClinicalTriage({
    symptoms: combined,
    duration: /\bweek|7 days|10 days|month\b/.test(combined) ? "over-week" : /\b3 days|4 days\b/.test(combined) ? "2-3-days" : "today",
    ageGroup: /\bchild|kid|baby|son|daughter|pediatric\b/.test(combined)
      ? "pediatric"
      : /\b6[0-9]|7[0-9]|8[0-9]|senior|elderly|grand\b/.test(combined)
        ? "senior"
        : "adult",
  })

  const top = triage.conditions[0]
  const alt = triage.conditions[1]
  const medNotes = matchedMedicines.length > 0
    ? matchedMedicines.map((m) => `**${m.name} (${m.brand})** — ${m.dosage} (${m.prescriptionRequired ? "Rx" : "OTC"})`)
    : (top?.medicines || []).slice(0, 3).map((m) => `**${m}**`)

  const durationAck =
    /\b\d+\s*(day|days|hr|hour|hours|week|weeks)\b/.exec(clean)?.[0]
      ? `Noting your symptom timeline (${/\b\d+\s*(day|days|hr|hour|hours|week|weeks)\b/.exec(clean)?.[0]}): `
      : ""

  return {
    response: [
      `🩺 **Clinical Impression (${triage.severity.toUpperCase()} Priority):**`,
      `${durationAck}Your description aligns most closely with **${top.name}** (${top.probability}% symptom alignment)${alt ? `, with **${alt.name}** also considered` : ""}.`,
      "",
      `**About ${top.name}:** ${top.description}`,
      "",
      "**Actionable Care Plan:**",
      ...triage.recommendations.slice(0, 3).map((r) => `- ${r}`),
      ...(medNotes.length > 0 ? ["", "**Commonly Referenced Options (Verify Before Use):**", ...medNotes.map((m) => `- ${m}`)] : []),
      "",
      "**Red Flags (Call 102 / 108):** Rapidly rising fever with confusion/stiff neck, chest pain, or shortness of breath.",
      "",
      "**Follow-up Questions:**",
      "1. How many days has this been present, and is it worsening?",
      "2. Do you have any other symptoms like fever, nausea, or medication allergies?",
    ].join("\n"),
    followUps: [
      `When should I see a doctor for ${top.name}?`,
      "Which OTC medicines are safest here?",
      "Are there side effects I should watch for?",
    ],
    aiStatus: "Offline Clinical Intelligence Engine (Zero-API Reasoning)",
  }
}

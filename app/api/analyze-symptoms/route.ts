import { generateText } from "ai"
import { openai } from "@ai-sdk/openai"
import { type NextRequest, NextResponse } from "next/server"

// Enhanced symptom-to-condition mapping
const symptomDatabase = {
  // Respiratory conditions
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

  // Gastrointestinal conditions
  "stomach pain": {
    conditions: ["Gastritis", "Food Poisoning", "Appendicitis", "IBS", "Ulcer"],
    severity: ["Moderate", "Moderate", "Severe", "Mild", "Moderate"],
  },
  nausea: {
    conditions: ["Food Poisoning", "Gastroenteritis", "Pregnancy", "Migraine", "Acid Reflux"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate", "Mild"],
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
    conditions: ["IBS", "Gastritis", "Food Intolerance"],
    severity: ["Mild", "Mild", "Mild"],
  },
  constipation: {
    conditions: ["IBS", "Dehydration", "Dietary Issue"],
    severity: ["Mild", "Mild", "Mild"],
  },

  // Neurological conditions
  headache: {
    conditions: ["Tension Headache", "Migraine", "Sinusitis", "Hypertension", "Dehydration"],
    severity: ["Mild", "Moderate", "Moderate", "Moderate", "Mild"],
  },
  dizziness: {
    conditions: ["Vertigo", "Low Blood Pressure", "Dehydration", "Inner Ear Infection", "Anemia"],
    severity: ["Moderate", "Mild", "Mild", "Moderate", "Mild"],
  },
  fatigue: {
    conditions: ["Anemia", "Thyroid Disorder", "Depression", "Sleep Disorder", "Viral Infection"],
    severity: ["Moderate", "Moderate", "Mild", "Mild", "Mild"],
  },
  insomnia: {
    conditions: ["Anxiety", "Sleep Disorder", "Depression", "Hyperthyroidism"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate"],
  },
  anxiety: {
    conditions: ["Anxiety Disorder", "Panic Attack", "Hyperthyroidism"],
    severity: ["Moderate", "Severe", "Moderate"],
  },

  // Musculoskeletal conditions
  "joint pain": {
    conditions: ["Arthritis", "Rheumatoid Arthritis", "Gout", "Injury"],
    severity: ["Moderate", "Severe", "Severe", "Moderate"],
  },
  "back pain": {
    conditions: ["Muscle Strain", "Herniated Disc", "Sciatica", "Arthritis", "Kidney Stones"],
    severity: ["Mild", "Severe", "Moderate", "Moderate", "Severe"],
  },
  "muscle pain": {
    conditions: ["Muscle Strain", "Fibromyalgia", "Viral Infection", "Overuse", "Vitamin D Deficiency"],
    severity: ["Mild", "Moderate", "Mild", "Mild", "Mild"],
  },
  swelling: {
    conditions: ["Injury", "Arthritis", "Fluid Retention", "Heart Failure"],
    severity: ["Mild", "Moderate", "Mild", "Severe"],
  },

  // Skin conditions
  rash: {
    conditions: ["Allergic Reaction", "Eczema", "Contact Dermatitis", "Viral Rash", "Fungal Infection"],
    severity: ["Moderate", "Mild", "Mild", "Mild", "Mild"],
  },
  itching: {
    conditions: ["Allergic Reaction", "Dry Skin", "Eczema", "Insect Bite", "Fungal Infection"],
    severity: ["Moderate", "Mild", "Mild", "Mild", "Mild"],
  },
  acne: {
    conditions: ["Hormonal Imbalance", "Bacterial Infection"],
    severity: ["Mild", "Mild"],
  },
  dandruff: {
    conditions: ["Seborrheic Dermatitis", "Dry Scalp", "Fungal Infection"],
    severity: ["Mild", "Mild", "Mild"],
  },

  // Cardiovascular conditions
  "chest pain": {
    conditions: ["Heart Attack", "Angina", "Acid Reflux", "Muscle Strain", "Panic Attack"],
    severity: ["Severe", "Severe", "Mild", "Mild", "Moderate"],
  },
  palpitations: {
    conditions: ["Anxiety", "Arrhythmia", "Hyperthyroidism", "Caffeine Excess", "Anemia"],
    severity: ["Mild", "Moderate", "Moderate", "Mild", "Moderate"],
  },

  // Ear, Nose, Throat & Eyes
  "ear pain": {
    conditions: ["Ear Infection", "Swimmer's Ear", "Wax Buildup", "TMJ"],
    severity: ["Moderate", "Moderate", "Mild", "Mild"],
  },
  "eye redness": {
    conditions: ["Conjunctivitis", "Allergy", "Dry Eye", "Corneal Abrasion"],
    severity: ["Moderate", "Mild", "Mild", "Severe"],
  },
  toothache: {
    conditions: ["Dental Cavity", "Gum Infection", "Tooth Abscess", "Sinusitis"],
    severity: ["Moderate", "Mild", "Severe", "Mild"],
  },

  // General & Systemic
  fever: {
    conditions: ["Viral Infection", "Bacterial Infection", "Flu", "COVID-19", "UTI"],
    severity: ["Moderate", "Moderate", "Moderate", "Moderate", "Moderate"],
  },
  chills: {
    conditions: ["Flu", "Bacterial Infection", "Malaria", "Sepsis"],
    severity: ["Moderate", "Moderate", "Severe", "Severe"],
  },
  "weight loss": {
    conditions: ["Hyperthyroidism", "Diabetes", "Depression", "Cancer", "GI Disorder"],
    severity: ["Moderate", "Moderate", "Moderate", "Severe", "Moderate"],
  },
  "painful urination": {
    conditions: ["UTI", "Kidney Stones", "STI"],
    severity: ["Moderate", "Severe", "Moderate"],
  },

  // Newly Added Symptoms
  "loss of smell": {
    conditions: ["COVID-19", "Sinusitis", "Common Cold"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  "loss of taste": {
    conditions: ["COVID-19", "Sinusitis", "Common Cold"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  "night sweats": {
    conditions: ["Tuberculosis", "Menopause", "Hyperthyroidism", "Anxiety"],
    severity: ["Severe", "Moderate", "Moderate", "Mild"],
  },
  "hair loss": {
    conditions: ["Thyroid Disorder", "Nutritional Deficiency", "Stress"],
    severity: ["Moderate", "Mild", "Mild"],
  },
  "excessive thirst": {
    conditions: ["Diabetes", "Dehydration"],
    severity: ["Moderate", "Moderate"],
  },
  "frequent urination": {
    conditions: ["UTI", "Diabetes", "Prostate Enlargement"],
    severity: ["Moderate", "Moderate", "Moderate"],
  },
  "blurred vision": {
    conditions: ["Diabetes", "Hypertension", "Migraine", "Eye Infection"],
    severity: ["Severe", "Moderate", "Moderate", "Moderate"],
  },
  numbness: {
    conditions: ["Nerve Damage", "Vitamin B12 Deficiency", "Diabetes", "Stroke"],
    severity: ["Moderate", "Moderate", "Moderate", "Severe"],
  },
  tingling: {
    conditions: ["Nerve Damage", "Vitamin B12 Deficiency", "Anxiety"],
    severity: ["Moderate", "Moderate", "Mild"],
  },
  "muscle weakness": {
    conditions: ["Vitamin D Deficiency", "Anemia", "Hypothyroidism", "Stroke"],
    severity: ["Mild", "Moderate", "Moderate", "Severe"],
  },
  "stiff neck": {
    conditions: ["Muscle Strain", "Meningitis", "Tension Headache"],
    severity: ["Mild", "Severe", "Moderate"],
  },
  confusion: {
    conditions: ["Dehydration", "Stroke", "Severe Infection", "Hypoglycemia"],
    severity: ["Moderate", "Severe", "Severe", "Severe"],
  },
  "memory loss": {
    conditions: ["Dementia", "Vitamin B12 Deficiency", "Stress", "Depression"],
    severity: ["Severe", "Moderate", "Mild", "Moderate"],
  },
  "difficulty swallowing": {
    conditions: ["Viral Pharyngitis", "Strep Throat", "GERD", "Tonsillitis"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate"],
  },
  hoarseness: {
    conditions: ["Laryngitis", "GERD", "Common Cold"],
    severity: ["Mild", "Mild", "Mild"],
  },
  "bloody stool": {
    conditions: ["Hemorrhoids", "IBS", "Gastric Ulcer"],
    severity: ["Moderate", "Mild", "Severe"],
  },
  "dark urine": {
    conditions: ["Dehydration", "Liver Disease", "Hepatitis"],
    severity: ["Moderate", "Severe", "Severe"],
  },
  "yellow skin": {
    conditions: ["Jaundice", "Liver Disease", "Hepatitis"],
    severity: ["Severe", "Severe", "Severe"],
  },
  "bruising easily": {
    conditions: ["Anemia", "Vitamin C Deficiency", "Leukemia"],
    severity: ["Moderate", "Mild", "Severe"],
  },
  nosebleeds: {
    conditions: ["Dry Air", "Hypertension", "Allergies"],
    severity: ["Mild", "Moderate", "Mild"],
  },
  "dry mouth": {
    conditions: ["Dehydration", "Anxiety", "Diabetes"],
    severity: ["Mild", "Mild", "Moderate"],
  },
  "pelvic pain": {
    conditions: ["UTI", "Menstrual Cramps", "Ovarian Cyst"],
    severity: ["Moderate", "Moderate", "Severe"],
  },
  "cold hands": {
    conditions: ["Anemia", "Poor Circulation", "Hypothyroidism"],
    severity: ["Mild", "Moderate", "Moderate"],
  },
} as const

type LocalCondition = {
  name: string
  probability: number
  description: string
  symptoms: string[]
  severity: "Mild" | "Moderate" | "Severe"
  recommendations: string[]
  whenToSeekCare: string
  medicines: string[] // Added medicines
}

function analyzeSymptoms(symptomsInput: string | string[]) {
  const text = Array.isArray(symptomsInput)
    ? symptomsInput.join(", ")
    : typeof symptomsInput === "string"
      ? symptomsInput
      : ""
  const symptoms = text
    .toLowerCase()
    .split(/[,\n]/)
    .map((s) => s.trim())
    .filter(Boolean)

  const foundConditions = new Map<
    string,
    {
      name: string
      probability: number
      symptoms: string[]
      severity: "Mild" | "Moderate" | "Severe"
      matchedSymptoms: string[]
    }
  >()

  // Fuzzy match keywords against symptom text
  const matchSymptom = (text: string, keyword: string) => {
    const t = text.toLowerCase().trim();
    const k = keyword.toLowerCase().trim();
    // Exact match
    if (t === k) return true;
    // Text contains keyword as a complete phrase
    if (t.includes(k)) return true;
    // Do NOT match if keyword contains text (removes false positives like 'pain' matching 'painful urination')
    return false;
  }

  // Analyze each symptom
  symptoms.forEach((symptom) => {
    Object.keys(symptomDatabase).forEach((key) => {
      if (matchSymptom(symptom, key)) {
        const data = symptomDatabase[key as keyof typeof symptomDatabase]
        data.conditions.forEach((condition, index) => {
          if (!foundConditions.has(condition)) {
            foundConditions.set(condition, {
              name: condition,
              probability: 0,
              symptoms: [],
              severity: data.severity[index],
              matchedSymptoms: [],
            })
          }

          const existing = foundConditions.get(condition)
          if (existing) {
            existing.probability += 25 // Increase probability for each matching symptom
            existing.matchedSymptoms.push(symptom)
          }
        })
      }
    })
  })

  // Convert to array and sort by probability
  const conditions = Array.from(foundConditions.values())
    .sort((a, b) => b.probability - a.probability)
    .slice(0, 3) // Top 3 conditions
    .map((condition) => ({
      ...condition,
      probability: Math.min(condition.probability, 85), // Cap at 85%
      description: getConditionDescription(condition.name),
      symptoms: getConditionSymptoms(condition.name),
      recommendations: getConditionRecommendations(condition.name, condition.severity),
      whenToSeekCare: getWhenToSeekCare(condition.severity),
      medicines: getConditionMedicines(condition.name), // Added medicines
    }))

  return conditions.length > 0 ? (conditions as LocalCondition[]) : getDefaultCondition(symptoms)
}

function getConditionMedicines(condition: string): string[] {
  const medicineMap: { [key: string]: string[] } = {
    "Common Cold": ["Paracetamol", "Cetirizine", "Loratadine", "Grilinctus"],
    "Bronchitis": ["Azithromycin", "Asthalin", "Paracetamol"],
    "Pneumonia": ["Amoxicillin + Clavulanate", "Paracetamol"],
    "Asthma": ["Asthalin", "Montelukast", "Asmanex"],
    "Allergic Rhinitis": ["Cetirizine", "Levocetirizine", "Loratadine"],
    "Sinusitis": ["Amoxicillin", "Paracetamol", "Cetirizine"],
    "Viral Pharyngitis": ["Paracetamol", "Aspirin", "Salt Water Gargle"],
    "Strep Throat": ["Amoxicillin", "Azithromycin", "Paracetamol"],
    "Tonsillitis": ["Amoxicillin + Clavulanate", "Paracetamol"],
    "Gastritis": ["Pantoprazole", "Omeprazole", "Sucralfate", "Gelusil"],
    "Food Poisoning": ["Electral ORS", "Loperamide", "Domperidone", "Metronidazole"],
    "IBS": ["Loperamide", "Domperidone"],
    "Gastroenteritis": ["Electral ORS", "Metronidazole", "Paracetamol"],
    "Acid Reflux": ["Pantoprazole", "Omeprazole", "Ranitidine", "Digene"],
    "GERD": ["Pantoprazole", "Omeprazole", "Sucralfate"],
    "Ulcer": ["Omeprazole", "Sucralfate", "Pantoprazole"],
    "Tension Headache": ["Paracetamol", "Aspirin", "Ibuprofen"],
    "Migraine": ["Paracetamol", "Ibuprofen", "Naproxen"],
    "Hypertension": ["Amlodipine", "Enalapril", "Losartan", "Atenolol"],
    "Anemia": ["Iron Supplements", "Vitamin B Complex", "Folic Acid"],
    "Arthritis": ["Ibuprofen", "Diclofenac", "Paracetamol"],
    "Heart Attack": ["Aspirin", "Clopidogrel", "Nitroglycerin"],
    "Viral Infection": ["Paracetamol", "Vitamin C", "Zinc"],
    "Flu": ["Paracetamol", "Vitamin C", "Rest"],
    "Allergic Reaction": ["Cetirizine", "Loratadine", "Levocetirizine", "Betamethasone"],
    "Eczema": ["Betamethasone", "Moisturizer", "Cetirizine"],
    "Fungal Infection": ["Clotrimazole", "Ketoconazole", "Fluconazole", "Terbinafine"],
    "Ear Infection": ["Amoxicillin", "Paracetamol", "Otrivin", "Clotrimazole Ear Drops"],
    "Conjunctivitis": ["Moxifloxacin Eye Drops", "Refresh Tears"],
    "Dental Cavity": ["Ibuprofen", "Paracetamol", "Clove Oil"],
    "UTI": ["Ciprofloxacin", "Cefixime", "Nitrofurantoin"],
    "Anxiety": ["Alprazolam", "Counseling"],
    "Diabetes": ["Metformin", "Glimepiride", "Insulin Glargine"],
    "Thyroid Disorder": ["Levothyroxine"],
    "Vitamin D Deficiency": ["Vitamin D3 (Cholecalciferol)", "Calcium+D3"],
    "COVID-19": ["Paracetamol", "Vitamin C", "Zinc", "Limcee"],
    "Tuberculosis": ["Consult Doctor for Antibiotics"],
    "Dehydration": ["Electral ORS"],
    "Vitamin B12 Deficiency": ["Neurobion Forte"],
    "Nerve Damage": ["Neurobion Forte"],
    "Stroke": ["Ecosprin 75", "Atorvastatin"],
    "Meningitis": ["Consult Doctor for Antibiotics"],
    "Hypothyroidism": ["Thyrox 50", "Thyronorm 50"],
    "Hyperthyroidism": ["Consult Doctor"],
    "Laryngitis": ["Paracetamol", "Salt Water Gargle"],
    "Hemorrhoids": ["Consult Doctor"],
    "Liver Disease": ["Consult Doctor"],
    "Hepatitis": ["Consult Doctor"],
    "Jaundice": ["Consult Doctor"],
    "Vitamin C Deficiency": ["Limcee", "Zincovit"],
    "Leukemia": ["Consult Specialist"],
    "Prostate Enlargement": ["Consult Doctor"],
    "Eye Infection": ["Moxifloxacin Eye Drops", "Refresh Tears"],
    "Menstrual Cramps": ["Meftal-Spas", "Cyclopam"],
    "Ovarian Cyst": ["Consult Gynecologist"],
    "Nutritional Deficiency": ["Zincovit", "Dexorange"],
    "Stress": ["Counseling", "Meditation"],
    "Hypoglycemia": ["Glucose powder", "Sugar"],
    "Dementia": ["Consult Neurologist"],
  }

  return medicineMap[condition] || []
}

function getConditionDescription(condition: string): string {
  const descriptions: { [key: string]: string } = {
    "Common Cold": "A viral infection of the upper respiratory tract, typically mild and self-limiting.",
    Bronchitis: "Inflammation of the bronchial tubes, often following a cold or respiratory infection.",
    Pneumonia: "Infection that inflames air sacs in one or both lungs, which may fill with fluid.",
    Asthma: "A respiratory condition where airways narrow and swell, producing extra mucus.",
    "Allergic Rhinitis": "An allergic response causing runny nose, sneezing, and congestion.",
    Sinusitis: "Inflammation or swelling of the tissue lining the sinuses.",
    "Viral Pharyngitis": "Inflammation of the throat caused by viral infection.",
    "Strep Throat": "Bacterial infection causing severe throat pain and inflammation.",
    Tonsillitis: "Inflammation of the tonsils, usually due to viral or bacterial infection.",
    Gastritis: "Inflammation of the stomach lining, often causing pain and nausea.",
    "Food Poisoning": "Illness caused by consuming contaminated food or beverages.",
    Appendicitis: "Inflammation of the appendix, requiring immediate medical attention.",
    IBS: "Irritable Bowel Syndrome - a common disorder affecting the large intestine.",
    Gastroenteritis: "Inflammation of the stomach and intestines, often called stomach flu.",
    "Tension Headache": "Most common type of headache, often stress-related.",
    Migraine: "Severe headache often accompanied by nausea and light sensitivity.",
    Hypertension: "High blood pressure, often called the silent killer.",
    Vertigo: "Sensation of spinning or dizziness, often related to inner ear problems.",
    Anemia: "Condition where blood lacks enough healthy red blood cells.",
    Arthritis: "Inflammation of joints causing pain and stiffness.",
    "Heart Attack": "Serious medical emergency requiring immediate treatment.",
    "Viral Infection": "Infection caused by viruses, often self-limiting.",
    Flu: "Influenza - a respiratory illness caused by influenza viruses.",
    "Ear Infection": "Inflammation or infection of the middle or outer ear.",
    "Conjunctivitis": "Inflammation or infection of the outer membrane of the eyeball and the inner eyelid.",
    "Dental Cavity": "Permanently damaged areas in teeth that develop into tiny holes.",
    "UTI": "Urinary Tract Infection - an infection in any part of the urinary system.",
    "Anxiety": "A feeling of worry, nervousness, or unease, typically about an imminent event or something with an uncertain outcome.",
    "Diabetes": "A disease that occurs when your blood glucose, also called blood sugar, is too high.",
    "Vitamin D Deficiency": "Inadequate levels of vitamin D in the body, which can cause bone pain and muscle weakness.",
    "Eczema": "A condition that makes your skin red and itchy.",
    "Fungal Infection": "An inflammatory condition caused by a fungus.",
    "COVID-19": "An infectious disease caused by the SARS-CoV-2 virus.",
    "Tuberculosis": "A potentially serious infectious bacterial disease that mainly affects the lungs.",
    "Dehydration": "A condition caused by the excessive loss of water from the body.",
    "Vitamin B12 Deficiency": "A lack of vitamin B12, which can cause nerve damage and anemia.",
    "Nerve Damage": "Damage to nerves that can cause numbness, tingling, and pain.",
    "Stroke": "A medical emergency when blood supply to part of the brain is interrupted.",
    "Meningitis": "Inflammation of the protective membranes covering the brain and spinal cord.",
    "Hypothyroidism": "A condition in which the thyroid gland doesn't produce enough thyroid hormone.",
    "Hyperthyroidism": "Overactivity of the thyroid gland, resulting in a rapid heartbeat and an increased rate of metabolism.",
    "Laryngitis": "Inflammation of the voice box (larynx) from overuse, irritation, or infection.",
    "Hemorrhoids": "Swollen and inflamed veins in the rectum and anus that cause discomfort and bleeding.",
    "Liver Disease": "Any condition that damages the liver and prevents it from functioning well.",
    "Hepatitis": "Inflammation of the liver, usually caused by a viral infection.",
    "Jaundice": "A medical condition with yellowing of the skin or whites of the eyes, arising from excess of the pigment bilirubin.",
    "Vitamin C Deficiency": "A lack of vitamin C in the diet, leading to scurvy and poor wound healing.",
    "Leukemia": "Cancer of the body's blood-forming tissues, including the bone marrow and the lymphatic system.",
    "Prostate Enlargement": "A common condition as men get older, causing uncomfortable urinary symptoms.",
    "Menstrual Cramps": "Throbbing or cramping pains in the lower abdomen experienced just before and during menstrual periods.",
    "Ovarian Cyst": "Solid or fluid-filled sacs or pockets (cysts) within or on the surface of an ovary.",
    "Nutritional Deficiency": "An inadequate supply of essential nutrients in the diet.",
    "Stress": "A state of mental or emotional strain or tension resulting from adverse or demanding circumstances.",
    "Hypoglycemia": "Low blood sugar, the body's main energy source.",
    "Dementia": "A group of thinking and social symptoms that interferes with daily functioning.",
  }

  return descriptions[condition] || "A medical condition that requires professional evaluation."
}

function getConditionSymptoms(condition: string): string[] {
  const symptomMap: { [key: string]: string[] } = {
    "Common Cold": ["runny nose", "sneezing", "mild cough", "sore throat", "low-grade fever"],
    Bronchitis: ["persistent cough", "mucus production", "chest discomfort", "fatigue"],
    Pneumonia: ["high fever", "chills", "cough with phlegm", "shortness of breath", "chest pain"],
    Asthma: ["wheezing", "shortness of breath", "chest tightness", "coughing"],
    Gastritis: ["stomach pain", "nausea", "bloating", "loss of appetite"],
    "Food Poisoning": ["nausea", "vomiting", "diarrhea", "stomach cramps", "fever"],
    Migraine: ["severe headache", "nausea", "light sensitivity", "sound sensitivity"],
    "Tension Headache": ["dull headache", "pressure around head", "neck stiffness"],
    Arthritis: ["joint pain", "stiffness", "swelling", "reduced range of motion"],
    "Heart Attack": ["chest pain", "shortness of breath", "nausea", "sweating", "arm pain"],
    "UTI": ["painful urination", "frequent urination", "pelvic pain", "cloudy urine"],
    "Ear Infection": ["ear pain", "diminished hearing", "fluid drainage", "fever"],
    "Conjunctivitis": ["eye redness", "itching", "tearing", "discharge"],
    "COVID-19": ["fever", "cough", "loss of taste", "loss of smell", "fatigue"],
    "Tuberculosis": ["persistent cough", "night sweats", "weight loss", "fever"],
    "Dehydration": ["excessive thirst", "dry mouth", "dark urine", "fatigue", "dizziness"],
    "Hypothyroidism": ["fatigue", "weight gain", "cold hands", "muscle weakness", "hair loss"],
    "Hyperthyroidism": ["weight loss", "palpitations", "night sweats", "anxiety"],
    "Stroke": ["numbness", "muscle weakness", "confusion", "difficulty swallowing"],
    "Meningitis": ["stiff neck", "fever", "headache", "confusion"],
    "Liver Disease": ["yellow skin", "dark urine", "fatigue", "nausea"],
    "Diabetes": ["excessive thirst", "frequent urination", "blurred vision", "weight loss", "numbness"],
    "Vitamin B12 Deficiency": ["numbness", "tingling", "fatigue", "memory loss"],
  }

  return symptomMap[condition] || ["various symptoms", "discomfort", "general malaise"]
}

function getConditionRecommendations(condition: string, severity: string): string[] {
  const baseRecommendations = [
    "Monitor your symptoms closely",
    "Stay hydrated and get adequate rest",
    "Maintain a healthy diet",
  ]

  const severityRecommendations: { [key: string]: string[] } = {
    Mild: [
      "Rest and home care may be sufficient",
      "Over-the-counter medications may help",
      "Consult a doctor if symptoms worsen",
    ],
    Moderate: [
      "Schedule an appointment with your doctor",
      "Follow prescribed treatment plans",
      "Monitor symptoms and report changes",
    ],
    Severe: [
      "Seek immediate medical attention",
      "Do not delay treatment",
      "Call emergency services if symptoms worsen rapidly",
    ],
  }

  const conditionSpecific: { [key: string]: string[] } = {
    "Heart Attack": ["Call 102 immediately", "Chew aspirin if not allergic", "Do not drive yourself"],
    Appendicitis: ["Seek emergency care immediately", "Do not eat or drink", "Do not take pain medications"],
    Asthma: ["Use prescribed inhaler", "Avoid known triggers", "Keep rescue medications handy"],
    "Food Poisoning": ["Stay hydrated with clear fluids", "Avoid solid foods initially", "Use ORS solution"],
    "Ear Infection": ["Apply a warm compress", "Avoid getting water in the ear"],
    "UTI": ["Drink plenty of water", "Avoid holding urine"],
  }

  return [
    ...baseRecommendations,
    ...(severityRecommendations[severity] || []),
    ...(conditionSpecific[condition] || []),
    "For emergencies, call 102 (Ambulance) or 108 (Emergency Services)",
  ]
}

function getWhenToSeekCare(severity: string): string {
  const careAdvice: { [key: string]: string } = {
    Mild: "If symptoms persist for more than 3-5 days or worsen significantly",
    Moderate: "Within 24-48 hours, or sooner if symptoms worsen",
    Severe: "Immediately - do not delay seeking medical care",
  }

  return careAdvice[severity] || "Consult healthcare professional for proper evaluation"
}

function getDefaultCondition(symptoms: string[]): LocalCondition[] {
  return [
    {
      name: "General Health Concern",
      probability: 60,
      description: "Your symptoms suggest a condition that would benefit from professional medical evaluation.",
      symptoms,
      severity: "Moderate",
      recommendations: [
        "Schedule an appointment with a healthcare provider",
        "Keep track of when symptoms occur and their severity",
        "Stay hydrated and get adequate rest",
        "Avoid self-medication without professional guidance",
        "For emergencies, call 102 (Ambulance) or 108 (Emergency Services)",
      ],
      whenToSeekCare: "As soon as possible for proper diagnosis and treatment",
      medicines: [],
    },
  ]
}

function toUiShape(conditions: LocalCondition[]) {
  // Determine overall severity (worst among conditions)
  const order = { Severe: 3, Moderate: 2, Mild: 1 } as const
  const overall =
    conditions.reduce(
      (acc, c) => (order[c.severity] > order[acc] ? c.severity : acc),
      "Mild" as LocalCondition["severity"],
    ) || "Mild"

  // Create a simple merged recommendations list
  const recSet = new Set<string>()
  conditions.forEach((c) => c.recommendations.forEach((r) => recSet.add(r)))

  return {
    conditions: conditions.map((c) => ({
      name: c.name,
      probability: c.probability,
      description: c.description,
      severity: c.severity.toLowerCase(),
      medicines: c.medicines || [], // Include medicines in the UI shape
    })),
    recommendations: Array.from(recSet),
    severity: overall.toLowerCase(),
    disclaimer:
      "This analysis is for informational purposes only and should not replace professional medical advice. For emergencies, call 102 (Ambulance) or 108 (Emergency Services).",
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const raw = body?.symptoms
    const input = Array.isArray(raw) ? raw : typeof raw === "string" ? raw : ""
    if (!input || (Array.isArray(input) && input.length === 0) || (typeof input === "string" && !input.trim())) {
      return NextResponse.json({ error: "Symptoms are required" }, { status: 400 })
    }

    // Local analysis first (works without any API keys)
    const localConditions = analyzeSymptoms(input)

    // No API key: return local-only results in the UI shape
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json({
        ...toUiShape(localConditions),
        aiStatus: "Local analysis - AI enhancement unavailable",
      })
    }

    // Try AI enhancement using the AI SDK.
    try {
      const { text } = await generateText({
        model: openai("gpt-4o") as unknown as Parameters<typeof generateText>[0]["model"],
        system: `You are an expert medical AI diagnostician.
- Always include a medical disclaimer with Indian emergency numbers (102/108).
- Base your analysis heavily on the provided symptoms. DO NOT hallucinate rare conditions unless specifically indicated.
- Provide highly accurate, common conditions first.
- Only suggest common, over-the-counter medicines or clearly state if prescription is needed.
Return STRICT JSON with:
{
  "disclaimer": "text",
  "possibleConditions": [
    {
      "name": "string",
      "probability": number,
      "description": "string",
      "symptoms": ["..."],
      "severity": "Mild|Moderate|Severe",
      "recommendations": ["..."],
      "whenToSeekCare": "string",
      "medicines": ["..."]
    }
  ]
}`,
        prompt: `Analyze these symptoms for an Indian patient, ensuring high accuracy.

Symptoms: ${Array.isArray(input) ? input.join(", ") : input}

Base analysis to refine (you may correct probabilities or add missing obvious conditions, but keep it realistic):
${JSON.stringify(localConditions, null, 2)}`,
      })

      let enhanced = null as null | {
        disclaimer: string
        possibleConditions: LocalCondition[]
      }

      try {
        enhanced = JSON.parse(text)
      } catch {
        enhanced = null
      }

      if (enhanced?.possibleConditions?.length) {
        // Map to UI shape expected by the client (conditions + recommendations + severity)
        const ui = toUiShape(enhanced.possibleConditions)
        return NextResponse.json({
          ...ui,
          // Prefer AI disclaimer if provided
          disclaimer: enhanced.disclaimer || ui.disclaimer,
          aiStatus: "AI-enhanced analysis successful",
        })
      }

      // If parsing failed or AI returned unexpected shape, fall back to local
      return NextResponse.json({
        ...toUiShape(localConditions),
        aiStatus: "AI parsing failed - using local analysis",
      })
    } catch (aiErr) {
      console.error("AI API Error:", aiErr)
      return NextResponse.json({
        ...toUiShape(localConditions),
        aiStatus: "AI service unavailable - using local analysis",
      })
    }
  } catch (error) {
    console.error("Error analyzing symptoms:", error)
    return NextResponse.json(
      {
        error:
          "Failed to analyze symptoms. Please try again or consult a healthcare professional. For emergencies, call 102 or 108.",
      },
      { status: 500 },
    )
  }
}

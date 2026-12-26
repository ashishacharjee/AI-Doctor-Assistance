import { detectEmergency } from "@/lib/emergency-detector"
import { searchMedicines } from "@/lib/medicine-database"

export type SymptomProfile = {
  conditions: readonly string[]
  severity: readonly ("Mild" | "Moderate" | "Severe")[]
  weights?: readonly number[]
}

export const SYMPTOM_DATABASE: Record<string, SymptomProfile> = {
  cough: {
    conditions: ["Common Cold", "Bronchitis", "Pneumonia", "Asthma", "COVID-19"],
    severity: ["Mild", "Moderate", "Severe", "Moderate", "Moderate"],
  },
  "runny nose": {
    conditions: ["Common Cold", "Allergic Rhinitis", "Sinusitis", "COVID-19"],
    severity: ["Mild", "Mild", "Moderate", "Moderate"],
  },
  "sore throat": {
    conditions: ["Viral Pharyngitis", "Strep Throat", "Tonsillitis", "Common Cold"],
    severity: ["Mild", "Moderate", "Moderate", "Mild"],
  },
  "shortness of breath": {
    conditions: ["Asthma", "Pneumonia", "Heart Disease", "COPD", "Anxiety"],
    severity: ["Moderate", "Severe", "Severe", "Severe", "Mild"],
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
    conditions: ["Gastritis", "Gastroenteritis", "Food Poisoning", "Typhoid Fever", "Appendicitis"],
    severity: ["Moderate", "Moderate", "Moderate", "Moderate", "Severe"],
  },
  "lower right abdominal pain": {
    conditions: ["Appendicitis", "Gastroenteritis", "Kidney Stones"],
    severity: ["Severe", "Moderate", "Severe"],
  },
  nausea: {
    conditions: ["Gastroenteritis", "Food Poisoning", "Hepatitis / Jaundice", "Migraine", "Gastritis"],
    severity: ["Moderate", "Moderate", "Moderate", "Moderate", "Mild"],
  },
  diarrhea: {
    conditions: ["Gastroenteritis", "Food Poisoning", "IBS", "Typhoid Fever"],
    severity: ["Moderate", "Moderate", "Mild", "Moderate"],
  },
  vomiting: {
    conditions: ["Food Poisoning", "Gastroenteritis", "Migraine", "Appendicitis", "Pyelonephritis"],
    severity: ["Moderate", "Moderate", "Moderate", "Severe", "Severe"],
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
    conditions: ["IBS", "Dehydration", "Typhoid Fever", "Hypothyroidism"],
    severity: ["Mild", "Mild", "Moderate", "Moderate"],
  },
  "loss of appetite": {
    conditions: ["Typhoid Fever", "Hepatitis / Jaundice", "Viral Infection", "Appendicitis"],
    severity: ["Moderate", "Moderate", "Mild", "Severe"],
  },
  "yellow eyes": {
    conditions: ["Hepatitis / Jaundice"],
    severity: ["Severe"],
  },
  "dark urine": {
    conditions: ["Hepatitis / Jaundice", "Dehydration", "Kidney Stones", "UTI"],
    severity: ["Severe", "Mild", "Severe", "Moderate"],
  },
  "blood in stool": {
    conditions: ["Gastroenteritis", "Ulcer", "Dysentery"],
    severity: ["Severe", "Severe", "Severe"],
  },
  headache: {
    conditions: ["Tension Headache", "Migraine", "Sinusitis", "Dengue Fever", "Hypertension"],
    severity: ["Mild", "Moderate", "Moderate", "Moderate", "Moderate"],
  },
  "eye pain": {
    conditions: ["Dengue Fever", "Sinusitis", "Migraine", "Conjunctivitis"],
    severity: ["Moderate", "Moderate", "Moderate", "Mild"],
  },
  dizziness: {
    conditions: ["Vertigo", "Dehydration", "Low Blood Pressure", "Anemia", "Ear Infection"],
    severity: ["Moderate", "Mild", "Mild", "Mild", "Moderate"],
  },
  fatigue: {
    conditions: ["Viral Infection", "Anemia", "Typhoid Fever", "Hypothyroidism", "Dengue Fever"],
    severity: ["Mild", "Moderate", "Moderate", "Moderate", "Moderate"],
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
    conditions: ["Dengue Fever", "Chikungunya", "Arthritis", "Gout", "Rheumatoid Arthritis"],
    severity: ["Moderate", "Moderate", "Moderate", "Severe", "Severe"],
  },
  "back pain": {
    conditions: ["Muscle Strain", "Kidney Stones", "Pyelonephritis", "Sciatica", "Arthritis"],
    severity: ["Mild", "Severe", "Severe", "Moderate", "Moderate"],
  },
  "muscle pain": {
    conditions: ["Viral Infection", "Flu", "Dengue Fever", "Chikungunya", "Muscle Strain"],
    severity: ["Mild", "Moderate", "Moderate", "Moderate", "Mild"],
  },
  swelling: {
    conditions: ["Injury", "Arthritis", "Chikungunya", "Fluid Retention"],
    severity: ["Mild", "Moderate", "Moderate", "Mild"],
  },
  rash: {
    conditions: ["Allergic Reaction", "Dengue Fever", "Contact Dermatitis", "Eczema", "Fungal Infection"],
    severity: ["Moderate", "Moderate", "Mild", "Mild", "Mild"],
  },
  itching: {
    conditions: ["Allergic Reaction", "Fungal Infection", "Dry Skin", "Eczema"],
    severity: ["Moderate", "Mild", "Mild", "Mild"],
  },
  acne: {
    conditions: ["Hormonal Imbalance", "Bacterial Infection"],
    severity: ["Mild", "Mild"],
  },
  "chest pain": {
    conditions: ["Heart Attack", "Angina", "Acid Reflux", "Muscle Strain", "Pneumonia"],
    severity: ["Severe", "Severe", "Mild", "Mild", "Severe"],
  },
  palpitations: {
    conditions: ["Anxiety", "Arrhythmia", "Hyperthyroidism", "Anemia", "Dehydration"],
    severity: ["Mild", "Severe", "Moderate", "Moderate", "Mild"],
  },
  "ear pain": {
    conditions: ["Ear Infection", "Sinusitis", "Wax Buildup"],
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
    conditions: ["Viral Infection", "Flu", "Dengue Fever", "Typhoid Fever", "Malaria", "COVID-19"],
    severity: ["Moderate", "Moderate", "Moderate", "Moderate", "Severe", "Moderate"],
  },
  chills: {
    conditions: ["Malaria", "Flu", "Pyelonephritis", "Pneumonia", "UTI"],
    severity: ["Severe", "Moderate", "Severe", "Severe", "Moderate"],
  },
  sweating: {
    conditions: ["Malaria", "Viral Infection", "Hypoglycemia", "Hyperthyroidism", "Heart Attack"],
    severity: ["Moderate", "Mild", "Moderate", "Moderate", "Severe"],
  },
  "weight loss": {
    conditions: ["Hyperthyroidism", "Diabetes", "Tuberculosis", "Nutritional Deficiency"],
    severity: ["Moderate", "Moderate", "Severe", "Mild"],
  },
  "painful urination": {
    conditions: ["UTI", "Pyelonephritis", "Kidney Stones"],
    severity: ["Moderate", "Severe", "Severe"],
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
    conditions: ["Tuberculosis", "Hyperthyroidism", "Malaria", "Anxiety"],
    severity: ["Severe", "Moderate", "Moderate", "Mild"],
  },
  "excessive thirst": {
    conditions: ["Diabetes", "Dehydration"],
    severity: ["Moderate", "Moderate"],
  },
  "frequent urination": {
    conditions: ["UTI", "Diabetes", "Pyelonephritis"],
    severity: ["Moderate", "Moderate", "Severe"],
  },
  "blurred vision": {
    conditions: ["Migraine", "Diabetes", "Hypertension"],
    severity: ["Moderate", "Severe", "Moderate"],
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
    conditions: ["Meningitis", "Muscle Strain", "Tension Headache"],
    severity: ["Severe", "Mild", "Moderate"],
  },
  "difficulty swallowing": {
    conditions: ["Tonsillitis", "Strep Throat", "Viral Pharyngitis", "GERD"],
    severity: ["Moderate", "Moderate", "Moderate", "Mild"],
  },
  "dry mouth": {
    conditions: ["Dehydration", "Diabetes", "Anxiety"],
    severity: ["Mild", "Moderate", "Mild"],
  },
}

const SYMPTOM_SYNONYMS: Record<string, string> = {
  pyrexia: "fever",
  febrile: "fever",
  temperature: "fever",
  "high temp": "fever",
  "high fever": "fever",
  bukhar: "fever",
  perspiration: "sweating",
  sweats: "sweating",
  sweat: "sweating",
  "cold sweat": "sweating",
  clammy: "sweating",
  migraine: "headache",
  "head ache": "headache",
  "throat pain": "sore throat",
  "scratchy throat": "sore throat",
  "burning urination": "painful urination",
  "burning pee": "painful urination",
  "pain while peeing": "painful urination",
  dysuria: "painful urination",
  "loose motion": "diarrhea",
  "loose motions": "diarrhea",
  "loose stools": "diarrhea",
  "watery stool": "diarrhea",
  "tummy ache": "stomach pain",
  "abdominal pain": "stomach pain",
  "belly pain": "stomach pain",
  "stomach cramps": "stomach pain",
  "lower right pain": "lower right abdominal pain",
  "right lower abdomen": "lower right abdominal pain",
  "right iliac": "lower right abdominal pain",
  "flank pain": "back pain",
  "lower back pain": "back pain",
  acidity: "heartburn",
  "sour burps": "heartburn",
  gas: "bloating",
  flatulence: "bloating",
  tired: "fatigue",
  tiredness: "fatigue",
  weakness: "fatigue",
  exhausted: "fatigue",
  lethargy: "fatigue",
  breathless: "shortness of breath",
  "short of breath": "shortness of breath",
  "difficulty breathing": "shortness of breath",
  dyspnea: "shortness of breath",
  vertigo: "dizziness",
  giddy: "dizziness",
  lightheaded: "dizziness",
  "room spinning": "dizziness",
  "stuffy nose": "runny nose",
  "blocked nose": "runny nose",
  "nasal congestion": "runny nose",
  cold: "runny nose",
  allergies: "sneezing",
  hives: "rash",
  "red spots": "rash",
  petechiae: "rash",
  sleeplessness: "insomnia",
  "can't sleep": "insomnia",
  "body ache": "muscle pain",
  "body aches": "muscle pain",
  "body pain": "muscle pain",
  bodyache: "muscle pain",
  myalgia: "muscle pain",
  "pain behind eyes": "eye pain",
  "retro orbital": "eye pain",
  "poor appetite": "loss of appetite",
  "no appetite": "loss of appetite",
  anorexia: "loss of appetite",
  "not hungry": "loss of appetite",
  jaundice: "yellow eyes",
  "yellow skin": "yellow eyes",
  "tea colored urine": "dark urine",
  "brown urine": "dark urine",
  "racing heart": "palpitations",
  "fast heartbeat": "palpitations",
  "pounding heart": "palpitations",
  "bloody stool": "blood in stool",
  "pins and needles": "tingling",
}

type DiseaseClinicalProfile = {
  hallmarks: readonly string[]
  supporting: readonly string[]
  severity: "mild" | "moderate" | "severe"
  specialist: string
  recommendedTests: readonly string[]
  medicines: readonly string[]
  description: string
  followUpQuestion: string
}

const DISEASE_CLINICAL_PROFILES: Record<string, DiseaseClinicalProfile> = {
  "Dengue Fever": {
    hallmarks: ["fever", "headache", "eye pain", "joint pain", "rash"],
    supporting: ["muscle pain", "fatigue", "nausea", "vomiting", "loss of appetite"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["Dengue NS1 Antigen", "CBC (Platelet Count & Hematocrit)", "Dengue IgM/IgG"],
    medicines: ["Paracetamol (Dolo 650)", "Electral ORS"],
    description:
      "Mosquito-borne viral fever marked by high fever, frontal/retro-orbital headache, severe bone/joint aches, and possible rash. Strictly avoid NSAIDs/Aspirin until platelets are checked.",
    followUpQuestion: "Do you have pain behind the eyes, severe body/bone pain, or notice tiny red spots or bleeding gums?",
  },
  "Typhoid Fever": {
    hallmarks: ["fever", "stomach pain", "loss of appetite", "headache"],
    supporting: ["constipation", "diarrhea", "fatigue", "muscle pain"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["Blood Culture", "Typhidot IgM", "CBC"],
    medicines: ["Paracetamol", "Electral ORS", "Physician-Prescribed Antibiotic (Cefixime / Azithromycin)"],
    description:
      "Bacterial enteric fever (Salmonella Typhi) presenting with step-ladder rising fever, abdominal discomfort, coated tongue, poor appetite, and constipation or loose stools.",
    followUpQuestion: "Has your fever been rising steadily day by day, accompanied by poor appetite or abdominal cramps?",
  },
  Malaria: {
    hallmarks: ["fever", "chills", "sweating"],
    supporting: ["headache", "nausea", "vomiting", "muscle pain", "fatigue", "night sweats"],
    severity: "severe",
    specialist: "General Physician",
    recommendedTests: ["Malaria Rapid Diagnostic Test (RDT)", "Peripheral Blood Smear (MP)", "CBC"],
    medicines: ["Paracetamol", "Electral ORS", "Urgent Physician Evaluation for Antimalarials"],
    description:
      "Parasitic infection characterized by cyclical spikes of fever accompanied by intense shivering rigors followed by profuse drenching sweats.",
    followUpQuestion: "Do your fevers come in repeating episodes with intense shaking chills followed by drenching sweats?",
  },
  Chikungunya: {
    hallmarks: ["fever", "joint pain", "swelling"],
    supporting: ["muscle pain", "rash", "headache", "fatigue"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["Chikungunya IgM ELISA", "CBC"],
    medicines: ["Paracetamol", "Electral ORS"],
    description:
      "Aedes-mosquito viral illness notable for abrupt fever alongside prominent, symmetrical pain and stiffness in wrists, ankles, and finger joints.",
    followUpQuestion: "Are small joints in your hands, wrists, or ankles visibly swollen or stiff first thing in the morning?",
  },
  "Hepatitis / Jaundice": {
    hallmarks: ["yellow eyes", "dark urine", "loss of appetite", "nausea"],
    supporting: ["stomach pain", "fatigue", "vomiting", "fever"],
    severity: "severe",
    specialist: "Gastroenterologist",
    recommendedTests: ["Liver Function Test (LFT / Bilirubin)", "Hepatitis A/E IgM", "HBsAg"],
    medicines: ["Consult Gastroenterologist Before Any Drug (Avoid Self-Medicating Paracetamol)"],
    description:
      "Liver inflammation impairing bilirubin clearance, producing yellowed sclera, tea-colored urine, right upper abdominal discomfort, and aversion to food.",
    followUpQuestion: "Have your eyes turned yellow or urine become dark tea-colored along with right-sided tummy discomfort?",
  },
  Appendicitis: {
    hallmarks: ["lower right abdominal pain", "vomiting", "loss of appetite"],
    supporting: ["stomach pain", "fever", "nausea"],
    severity: "severe",
    specialist: "General Surgeon / Emergency Care",
    recommendedTests: ["Abdominal Ultrasound / CT", "CBC (WBC Count)", "CRP"],
    medicines: ["Seek Urgent Hospital Evaluation (Do Not Take Painkillers Prior to Surgical Exam)"],
    description:
      "Acute inflammation of the appendix, typically shifting from central abdominal ache to sharp localized lower-right pain with nausea and poor appetite.",
    followUpQuestion: "Did tummy pain shift toward the lower right side and worsen when coughing or pressing gently?",
  },
  Pyelonephritis: {
    hallmarks: ["painful urination", "fever", "chills", "back pain"],
    supporting: ["frequent urination", "vomiting", "nausea", "dark urine"],
    severity: "severe",
    specialist: "Urologist",
    recommendedTests: ["Urine Routine & Culture", "CBC", "Renal Ultrasound"],
    medicines: ["Urgent Physician-Prescribed Antibiotic Course", "Paracetamol"],
    description:
      "Upper urinary tract (kidney) bacterial infection combining burning/frequent urination with systemic fever, flank pain, chills, or vomiting.",
    followUpQuestion: "Do you feel deep aching over one side of your mid-back/flank alongside fever or shivering?",
  },
  UTI: {
    hallmarks: ["painful urination", "frequent urination"],
    supporting: ["stomach pain", "dark urine", "fever"],
    severity: "moderate",
    specialist: "Urologist",
    recommendedTests: ["Urine Routine & Microscopy", "Urine Culture & Sensitivity"],
    medicines: ["Cefixime", "Ciprofloxacin", "Plenty of Fluids"],
    description:
      "Lower urinary tract bacterial irritation producing stinging/burning pain when passing urine, urinary urgency, and suprapubic discomfort.",
    followUpQuestion: "Is urination cloudy or foul-smelling, and do you have any fever or lower back tenderness?",
  },
  "Kidney Stones": {
    hallmarks: ["back pain", "painful urination", "dark urine"],
    supporting: ["nausea", "vomiting", "lower right abdominal pain"],
    severity: "severe",
    specialist: "Urologist",
    recommendedTests: ["KUB Ultrasound", "Urine Routine (RBCs)", "Serum Creatinine"],
    medicines: ["Consult Urologist", "Hydration"],
    description:
      "Renal calculus passing down the ureter causing sharp, wave-like flank-to-groin pain, nausea, and pinkish or dark urine.",
    followUpQuestion: "Does the pain come in sharp waves radiating from your side down toward the groin?",
  },
  "COVID-19": {
    hallmarks: ["fever", "loss of smell", "loss of taste", "cough"],
    supporting: ["sore throat", "fatigue", "shortness of breath", "headache", "muscle pain"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["RT-PCR / Rapid Antigen Test", "Pulse Oximetry (SpO2)"],
    medicines: ["Paracetamol", "Vitamin C", "Zinc"],
    description:
      "SARS-CoV-2 respiratory illness featuring fever, dry cough, throat soreness, and distinctive loss of smell or taste.",
    followUpQuestion: "What is your oxygen saturation (SpO2), and have you had recent contact with anyone unwell?",
  },
  Flu: {
    hallmarks: ["fever", "cough", "chills", "muscle pain"],
    supporting: ["sore throat", "headache", "fatigue", "runny nose"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["Clinical Exam", "Influenza Rapid Test (if high-risk)"],
    medicines: ["Paracetamol", "Electral ORS", "Vitamin C"],
    description:
      "Seasonal influenza triggering sudden onset fever, chills, generalized body aches, dry cough, and marked lethargy.",
    followUpQuestion: "Did your fever and body aches come on abruptly over just a few hours?",
  },
  "Common Cold": {
    hallmarks: ["runny nose", "sneezing", "sore throat"],
    supporting: ["cough", "headache", "fatigue"],
    severity: "mild",
    specialist: "General Physician",
    recommendedTests: ["Usually Clinical (No Lab Needed Unless Prolonged)"],
    medicines: ["Paracetamol", "Cetirizine", "Saline Nasal Spray"],
    description:
      "Mild upper respiratory viral infection centered on nasal congestion, sneezing, scratchy throat, and low-grade malaise.",
    followUpQuestion: "Are symptoms mostly confined to your nose and throat without high fever?",
  },
  "Allergic Rhinitis": {
    hallmarks: ["sneezing", "runny nose", "itching"],
    supporting: ["eye redness"],
    severity: "mild",
    specialist: "ENT Specialist",
    recommendedTests: ["Clinical Evaluation / IgE if Chronic"],
    medicines: ["Cetirizine", "Levocetirizine", "Loratadine"],
    description:
      "Histamine-triggered nasal hypersensitivity causing repetitive sneezing, watery discharge, and itchy eyes/nose after dust or pollen exposure.",
    followUpQuestion: "Do symptoms flare predictably around dust, weather changes, pets, or morning hours?",
  },
  Sinusitis: {
    hallmarks: ["headache", "runny nose", "eye pain"],
    supporting: ["toothache", "ear pain", "loss of smell", "cough"],
    severity: "moderate",
    specialist: "ENT Specialist",
    recommendedTests: ["ENT Nasal Exam", "X-Ray / CT PNS if Recurrent"],
    medicines: ["Paracetamol", "Cetirizine", "Steam Inhalation"],
    description:
      "Sinus cavity congestion producing facial pressure around cheeks, forehead, or upper teeth that worsens when leaning forward.",
    followUpQuestion: "Does bending forward make the pressure around your forehead or cheekbones feel heavier?",
  },
  "Viral Pharyngitis": {
    hallmarks: ["sore throat", "difficulty swallowing"],
    supporting: ["runny nose", "cough", "fever"],
    severity: "mild",
    specialist: "ENT Specialist",
    recommendedTests: ["Throat Exam"],
    medicines: ["Paracetamol", "Warm Salt Water Gargle"],
    description:
      "Viral inflammation of the throat lining leading to pain on swallowing, soothing hydration, and recovery over 3–5 days.",
    followUpQuestion: "Do you see white patches on your tonsils or have tender neck glands?",
  },
  "Strep Throat": {
    hallmarks: ["sore throat", "fever", "difficulty swallowing"],
    supporting: ["headache", "stomach pain"],
    severity: "moderate",
    specialist: "ENT Specialist",
    recommendedTests: ["Rapid Strep Test / Throat Swab Culture"],
    medicines: ["Amoxicillin", "Azithromycin", "Paracetamol"],
    description:
      "Bacterial group-A streptococcal throat infection typically causing sudden sore throat, fever, and pain swallowing without prominent cough.",
    followUpQuestion: "Do you have high fever and swollen neck lymph nodes without a runny nose or cough?",
  },
  Tonsillitis: {
    hallmarks: ["sore throat", "difficulty swallowing", "fever"],
    supporting: ["ear pain", "headache"],
    severity: "moderate",
    specialist: "ENT Specialist",
    recommendedTests: ["Throat Exam", "ASLO / CBC if Recurrent"],
    medicines: ["Amoxicillin + Clavulanate", "Paracetamol", "Betadine Gargle"],
    description:
      "Swollen, inflamed palatine tonsils causing painful swallowing and referred earache.",
    followUpQuestion: "Are both sides of your throat visibly swollen or showing white spots?",
  },
  Bronchitis: {
    hallmarks: ["cough", "wheezing"],
    supporting: ["fatigue", "shortness of breath", "sore throat", "fever"],
    severity: "moderate",
    specialist: "Pulmonologist",
    recommendedTests: ["Chest Auscultation", "Chest X-Ray (if >2 weeks)"],
    medicines: ["Paracetamol", "Azithromycin (if bacterial)", "Asthalin (if wheezy)"],
    description:
      "Inflammation of bronchial airways causing productive cough, mild chest soreness, and lingering wheeze after a cold.",
    followUpQuestion: "Are you bringing up yellow/green phlegm when you cough?",
  },
  Pneumonia: {
    hallmarks: ["fever", "cough", "shortness of breath", "chills"],
    supporting: ["chest pain", "sweating", "fatigue"],
    severity: "severe",
    specialist: "Pulmonologist",
    recommendedTests: ["Chest X-Ray", "CBC & CRP", "Pulse Oximetry (SpO2)"],
    medicines: ["Amoxicillin + Clavulanate", "Paracetamol", "Prompt In-Person Medical Exam"],
    description:
      "Lower respiratory lung infection combining fever, chills, productive cough, and fast or labored breathing.",
    followUpQuestion: "Do you feel sharp chest pain when taking a deep breath or notice rapid breathing?",
  },
  Asthma: {
    hallmarks: ["wheezing", "shortness of breath", "cough"],
    supporting: ["chest pain", "insomnia"],
    severity: "moderate",
    specialist: "Pulmonologist",
    recommendedTests: ["Spirometry / Peak Flow Meter", "Pulse Oximetry"],
    medicines: ["Asthalin Inhaler", "Montelukast"],
    description:
      "Reversible airway narrowing triggering whistling wheeze, chest tightness, and shortness of breath, often worse at night or on exertion.",
    followUpQuestion: "Do you hear a high-pitched whistle on exhaling, or get worse around cold air or dust?",
  },
  COPD: {
    hallmarks: ["shortness of breath", "cough", "wheezing"],
    supporting: ["fatigue"],
    severity: "severe",
    specialist: "Pulmonologist",
    recommendedTests: ["Pulmonary Function Test (PFT)", "Chest X-Ray"],
    medicines: ["Consult Pulmonologist for Bronchodilator Inhaler Plan"],
    description:
      "Chronic airflow limitation typically in older adults or smokers with daily cough and exertional breathlessness.",
    followUpQuestion: "Have you had long-term daily cough with breathlessness during simple stairs or walking?",
  },
  "Gastroenteritis": {
    hallmarks: ["diarrhea", "vomiting", "nausea", "stomach pain"],
    supporting: ["fever", "loss of appetite", "bloating", "dry mouth"],
    severity: "moderate",
    specialist: "Gastroenterologist",
    recommendedTests: ["Stool Routine (if blood/mucus)", "Serum Electrolytes (if dehydrated)"],
    medicines: ["Electral ORS", "Paracetamol", "Zinc + Probiotic"],
    description:
      "Acute stomach and intestinal infection ('stomach flu') leading to watery diarrhea, cramps, and nausea; oral hydration is vital.",
    followUpQuestion: "Are you able to keep small sips of ORS down, and is your urine output normal?",
  },
  "Food Poisoning": {
    hallmarks: ["vomiting", "diarrhea", "nausea", "stomach pain"],
    supporting: ["fever", "chills"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["Hydration Monitoring", "Stool Culture if >48 hrs"],
    medicines: ["Electral ORS", "Domperidone", "Loperamide (only if non-bloody & afebrile)"],
    description:
      "Rapid-onset gastrointestinal upset hours after tainted food or water, causing cramping and nausea.",
    followUpQuestion: "Did symptoms start within 2–12 hours after eating outside food or dairy?",
  },
  Gastritis: {
    hallmarks: ["stomach pain", "bloating", "nausea", "heartburn"],
    supporting: ["loss of appetite"],
    severity: "moderate",
    specialist: "Gastroenterologist",
    recommendedTests: ["H. pylori Stool/Breath Test (if chronic)"],
    medicines: ["Pantoprazole", "Omeprazole", "Gelusil", "Sucralfate"],
    description:
      "Irritated stomach mucosa causing upper-middle abdominal burning/gnawing pain, early fullness, and nausea.",
    followUpQuestion: "Does your upper stomach burn or ache more when your stomach is empty or after spicy meals?",
  },
  GERD: {
    hallmarks: ["heartburn", "difficulty swallowing"],
    supporting: ["stomach pain", "bloating", "cough", "nausea"],
    severity: "moderate",
    specialist: "Gastroenterologist",
    recommendedTests: ["Clinical Assessment / Upper GI Endoscopy if Chronic"],
    medicines: ["Pan-D", "Pantoprazole", "Sucralfate"],
    description:
      "Recurrent acid reflux irritated when lying flat after meals, producing chest-line burning or sour regurgitation.",
    followUpQuestion: "Does burning discomfort climb behind the breastbone after meals or when lying down?",
  },
  "Acid Reflux": {
    hallmarks: ["heartburn"],
    supporting: ["bloating", "nausea"],
    severity: "mild",
    specialist: "General Physician",
    recommendedTests: ["No Lab Required Initially"],
    medicines: ["Digene", "Pan-D", "Omeprazole"],
    description:
      "Occasional stomach acid washback triggering indigestion or burning after heavy or late-night meals.",
    followUpQuestion: "Did this follow a heavy, oily, or late dinner?",
  },
  IBS: {
    hallmarks: ["bloating", "stomach pain", "constipation", "diarrhea"],
    supporting: ["nausea", "anxiety"],
    severity: "mild",
    specialist: "Gastroenterologist",
    recommendedTests: ["CBC, CRP & Celiac Screen (Rule-Out)"],
    medicines: ["Loperamide (diarrhea-predominant)", "Fiber / Probiotic"],
    description:
      "Functional gut motility sensitivity marked by recurrent cramping relieved by bowel movements alongside alternating stool patterns.",
    followUpQuestion: "Do abdominal cramps usually ease right after passing stool?",
  },
  Migraine: {
    hallmarks: ["headache", "nausea", "blurred vision", "vomiting"],
    supporting: ["dizziness", "eye pain"],
    severity: "moderate",
    specialist: "Neurologist",
    recommendedTests: ["Clinical Headache Diary (Neurology Exam if Red Flags)"],
    medicines: ["Paracetamol", "Naproxen", "Ibuprofen"],
    description:
      "Recurrent throbbing headache often on one side, accompanied by light/sound sensitivity, visual aura, or nausea.",
    followUpQuestion: "Is your headache throbbing on one side and worsened by bright light or loud noise?",
  },
  "Tension Headache": {
    hallmarks: ["headache"],
    supporting: ["stiff neck", "fatigue", "insomnia"],
    severity: "mild",
    specialist: "General Physician",
    recommendedTests: ["Blood Pressure Check"],
    medicines: ["Paracetamol", "Ibuprofen"],
    description:
      "Band-like tightness or dull ache across forehead, temples, or neck muscles linked to stress, posture, or dehydration.",
    followUpQuestion: "Does it feel like a steady tight band across both temples or the back of your neck?",
  },
  Hypertension: {
    hallmarks: ["headache", "dizziness", "blurred vision", "palpitations"],
    supporting: ["chest pain", "shortness of breath"],
    severity: "moderate",
    specialist: "Cardiologist",
    recommendedTests: ["Seated Cuff BP Monitoring", "ECG", "Renal Panel & Lipid Profile"],
    medicines: ["Amlodipine (Rx Only)", "Telmisartan / Losartan (Rx Only)"],
    description:
      "Elevated arterial blood pressure that often has no early symptoms until causing morning occipital headache, dizziness, or visual haze.",
    followUpQuestion: "Have you checked your seated resting blood pressure reading today?",
  },
  "Heart Attack": {
    hallmarks: ["chest pain", "shortness of breath", "sweating"],
    supporting: ["palpitations", "dizziness", "nausea", "vomiting"],
    severity: "severe",
    specialist: "Cardiologist (Emergency 102/108)",
    recommendedTests: ["IMMEDIATE ECG & Troponin-I at Emergency Room"],
    medicines: ["CALL 102 / 108 IMMEDIATELY"],
    description:
      "Possible acute coronary event with central chest pressure, breathlessness, cold sweat, or jaw/arm radiation. Emergency intervention saves heart muscle.",
    followUpQuestion: "Is the chest pressure spreading to your left arm, neck, or jaw with cold sweat?",
  },
  Angina: {
    hallmarks: ["chest pain", "shortness of breath"],
    supporting: ["palpitations", "sweating"],
    severity: "severe",
    specialist: "Cardiologist",
    recommendedTests: ["ECG", "Echocardiogram", "Troponin"],
    medicines: ["Urgent Cardiology Assessment"],
    description:
      "Reduced myocardial oxygen supply often triggered during physical exertion or stress.",
    followUpQuestion: "Does chest tightness appear specifically when walking uphill or exerting yourself?",
  },
  Arrhythmia: {
    hallmarks: ["palpitations", "dizziness"],
    supporting: ["shortness of breath", "chest pain", "fatigue"],
    severity: "severe",
    specialist: "Cardiologist",
    recommendedTests: ["12-Lead ECG", "24-Hour Holter Monitor", "Electrolytes & TSH"],
    medicines: ["Cardiologist Evaluation Required"],
    description:
      "Irregular, fluttering, or overly rapid heartbeat that can reduce steady blood flow and cause lightheadedness.",
    followUpQuestion: "Does your heartbeat feel noticeably irregular/skipping beats, or exceed 120 bpm at rest?",
  },
  Anemia: {
    hallmarks: ["fatigue", "dizziness", "palpitations"],
    supporting: ["shortness of breath", "headache"],
    severity: "moderate",
    specialist: "General Physician",
    recommendedTests: ["CBC (Hemoglobin & MCV)", "Serum Ferritin", "Vitamin B12 & Folate"],
    medicines: ["Iron Supplements", "Vitamin B Complex", "Folic Acid"],
    description:
      "Low hemoglobin oxygen-carrying capacity producing daytime fatigue, exertion breathlessness, palpitations, and pale eyelids/nails.",
    followUpQuestion: "Do you feel out of breath climbing a single flight of stairs or notice pale lower eyelids?",
  },
  "Vitamin B12 Deficiency": {
    hallmarks: ["numbness", "tingling", "fatigue"],
    supporting: ["dizziness", "constipation"],
    severity: "moderate",
    specialist: "Neurologist",
    recommendedTests: ["Serum Vitamin B12", "CBC"],
    medicines: ["Neurobion Forte", "Methylcobalamin 1500 mcg"],
    description:
      "Peripheral nerve and blood cell depletion very common in vegetarian diets, causing symmetrical tingling in hands/feet and fatigue.",
    followUpQuestion: "Do you feel pins-and-needles numbness in both toes or fingertips?",
  },
  Diabetes: {
    hallmarks: ["excessive thirst", "frequent urination", "weight loss"],
    supporting: ["blurred vision", "fatigue", "dry mouth", "numbness"],
    severity: "moderate",
    specialist: "Endocrinologist",
    recommendedTests: ["HbA1c", "Fasting & Post-Prandial Blood Glucose", "Urine Ketones"],
    medicines: ["Metformin (Rx)", "Glimepiride (Rx)"],
    description:
      "Elevated blood glucose pulling fluid into urine (causing thirst & frequent peeing) along with blurred lenses and unexplained tiredness.",
    followUpQuestion: "Have you been waking up repeatedly at night to pass urine or feeling unusually thirsty?",
  },
  Hypoglycemia: {
    hallmarks: ["sweating", "dizziness", "palpitations"],
    supporting: ["blurred vision", "fatigue", "anxiety"],
    severity: "moderate",
    specialist: "Endocrinologist",
    recommendedTests: ["Immediate Fingerstick Capillary Blood Glucose"],
    medicines: ["15g Fast-Acting Sugar / Glucon-D (if < 70 mg/dL)"],
    description:
      "Low blood glucose (< 70 mg/dL) producing sudden cold sweats, shakiness, racing pulse, and lightheadedness.",
    followUpQuestion: "Have you skipped a meal today or taken diabetes medication recently?",
  },
  Hyperthyroidism: {
    hallmarks: ["palpitations", "weight loss", "sweating", "insomnia"],
    supporting: ["anxiety", "fatigue", "diarrhea", "night sweats"],
    severity: "moderate",
    specialist: "Endocrinologist",
    recommendedTests: ["TSH, Free T3, Free T4"],
    medicines: ["Consult Endocrinologist"],
    description:
      "Overactive thyroid gland speeding up metabolism, driving weight loss despite good appetite, heat intolerance, tremor, and racing pulse.",
    followUpQuestion: "Have you lost weight unintentionally while feeling warm, jittery, or racing-hearted?",
  },
  Hypothyroidism: {
    hallmarks: ["fatigue", "constipation"],
    supporting: ["dry mouth", "muscle pain"],
    severity: "moderate",
    specialist: "Endocrinologist",
    recommendedTests: ["Serum TSH & Free T4"],
    medicines: ["Levothyroxine (Thyrox — Rx Adjusted by TSH)"],
    description:
      "Underactive thyroid metabolism slowing bowel habits, energy, and temperature regulation.",
    followUpQuestion: "Have you also noticed weight gain, cold intolerance, or dry skin?",
  },
  Tuberculosis: {
    hallmarks: ["cough", "night sweats", "weight loss", "fever"],
    supporting: ["fatigue", "loss of appetite", "chest pain"],
    severity: "severe",
    specialist: "Pulmonologist",
    recommendedTests: ["Sputum AFB / CBNAAT (GeneXpert)", "Chest X-Ray"],
    medicines: ["Consult DOTS / Pulmonologist Clinic"],
    description:
      "Prolonged cough (>2 weeks), evening fever spikes, drenching night sweats, and weight loss warrant prompt sputum & chest evaluation.",
    followUpQuestion: "Has your cough lasted longer than 2 weeks with evening fever or unexplained weight loss?",
  },
  Meningitis: {
    hallmarks: ["fever", "stiff neck", "headache"],
    supporting: ["vomiting", "blurred vision", "rash"],
    severity: "severe",
    specialist: "Emergency Care / Neurologist",
    recommendedTests: ["IMMEDIATE Hospital ER Evaluation"],
    medicines: ["CALL 102 / 108 IMMEDIATELY"],
    description:
      "Inflammation of brain/spinal membranes presenting with fever, neck stiffness on chin-to-chest flexion, severe headache, and vomiting.",
    followUpQuestion: "Is it painful or impossible to touch your chin toward your chest or look at bright light?",
  },
  Vertigo: {
    hallmarks: ["dizziness", "nausea"],
    supporting: ["vomiting", "ear pain"],
    severity: "moderate",
    specialist: "ENT Specialist",
    recommendedTests: ["Dix-Hallpike Positional Test", "Ear Exam"],
    medicines: ["Consult ENT for Canalith Repositioning / Betahistine"],
    description:
      "Inner ear balance disturbance producing brief spinning illusions triggered by rolling over in bed or turning the head.",
    followUpQuestion: "Does the room feel like it spins for seconds specifically when turning over in bed?",
  },
  Dehydration: {
    hallmarks: ["dry mouth", "dizziness", "dark urine", "excessive thirst"],
    supporting: ["fatigue", "headache", "constipation", "palpitations"],
    severity: "mild",
    specialist: "General Physician",
    recommendedTests: ["Serum Electrolytes if Severe Vomiting/Diarrhea"],
    medicines: ["Electral ORS", "Plain Water + Coconut Water"],
    description:
      "Fluid & salt deficit often following heat, fever, or vomiting/diarrhea; rehydrate in steady small sips of ORS.",
    followUpQuestion: "Have you had reduced urination or lightheadedness upon standing up?",
  },
  "Viral Infection": {
    hallmarks: ["fever", "fatigue", "muscle pain"],
    supporting: ["headache", "sore throat", "sweating", "loss of appetite"],
    severity: "mild",
    specialist: "General Physician",
    recommendedTests: ["CBC if Fever Persists > 3 Days"],
    medicines: ["Paracetamol", "Electral ORS", "Vitamin C", "Zinc"],
    description:
      "General seasonal viral syndrome causing low-to-moderate fever, fatigue, and mild generalized aches, usually self-limiting in 3–5 days.",
    followUpQuestion: "How many days has the fever lasted, and what is your peak temperature?",
  },
  "Allergic Reaction": {
    hallmarks: ["rash", "itching", "sneezing"],
    supporting: ["eye redness", "swelling"],
    severity: "moderate",
    specialist: "Dermatologist",
    recommendedTests: ["Allergen History Review"],
    medicines: ["Cetirizine", "Loratadine", "Levocetirizine", "Calamine Lotion"],
    description:
      "Immune hypersensitivity causing raised itchy hives or redness after foods, drugs, insect bites, or soaps. Seek ER if lip/tongue swelling occurs.",
    followUpQuestion: "Did you start a new medication, cosmetic, or food within 24 hours before the rash appeared?",
  },
  "Fungal Infection": {
    hallmarks: ["itching", "rash"],
    supporting: [],
    severity: "mild",
    specialist: "Dermatologist",
    recommendedTests: ["KOH Skin Scraping if Persistent"],
    medicines: ["Clotrimazole Cream", "Ketoconazole", "Fluconazole (Rx)"],
    description:
      "Superficial ringworm/tinea dermatophyte rash with itchy annular borders in warm skin folds; avoid OTC steroid creams.",
    followUpQuestion: "Does the itchy patch have a clear ring-shaped edge in groin, underarms, or foot areas?",
  },
  "Ear Infection": {
    hallmarks: ["ear pain", "fever"],
    supporting: ["dizziness", "runny nose"],
    severity: "moderate",
    specialist: "ENT Specialist",
    recommendedTests: ["Otoscopy Exam"],
    medicines: ["Paracetamol", "Amoxicillin (if bacterial, Rx)"],
    description:
      "Middle/outer ear inflammation causing throbbing earache, muffled hearing, or fever after swimming or upper respiratory congestion.",
    followUpQuestion: "Is there fluid draining from the ear canal or muffled hearing on that side?",
  },
  Conjunctivitis: {
    hallmarks: ["eye redness", "eye pain"],
    supporting: ["itching", "runny nose"],
    severity: "moderate",
    specialist: "Ophthalmologist / General Physician",
    recommendedTests: ["Slit-Lamp / Penlight Eye Exam"],
    medicines: ["Refresh Tears", "Moxifloxacin Eye Drops (Rx if purulent)"],
    description:
      "Conjunctival inflammation turning the whites of the eye pink with gritty irritation, tearing, or morning crusting.",
    followUpQuestion: "Are both eyes crusting shut in the morning with yellowish discharge or just watery?",
  },
  Anxiety: {
    hallmarks: ["anxiety", "palpitations", "insomnia"],
    supporting: ["shortness of breath", "dizziness", "sweating", "bloating", "tingling"],
    severity: "moderate",
    specialist: "Psychiatrist / Counselor",
    recommendedTests: ["TSH & ECG (To Exclude Organic Causes First)"],
    medicines: ["4-7-8 Breathing", "Counseling / Tele-MANAS 14416"],
    description:
      "Autonomic stress surge driving racing pulse, shallow breathing, chest tightness, stomach butterflies, and disrupted sleep.",
    followUpQuestion: "Do these symptoms peak in brief waves over 10–20 minutes alongside overwhelming worry?",
  },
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
  "Food Poisoning": ["Electral ORS", "Domperidone"],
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
  "Heart Attack": ["Call 102 / 108 Immediately"],
  Angina: ["Urgent Cardiology Assessment"],
  Arrhythmia: ["Cardiology Evaluation"],
  "Viral Infection": ["Paracetamol", "Vitamin C", "Zinc"],
  Flu: ["Paracetamol", "Vitamin C", "Electral ORS"],
  "Dengue Fever": ["Paracetamol (Dolo 650)", "Electral ORS"],
  "Typhoid Fever": ["Paracetamol", "Electral ORS"],
  Malaria: ["Paracetamol", "Electral ORS"],
  Chikungunya: ["Paracetamol", "Electral ORS"],
  "Hepatitis / Jaundice": ["Consult Gastroenterologist"],
  Appendicitis: ["Urgent Surgical Hospital Care"],
  Pyelonephritis: ["Urgent Medical Care"],
  "Allergic Reaction": ["Cetirizine", "Loratadine", "Levocetirizine"],
  Eczema: ["Moisturizer", "Cetirizine"],
  "Fungal Infection": ["Clotrimazole", "Ketoconazole", "Fluconazole"],
  "Ear Infection": ["Paracetamol", "Amoxicillin"],
  Conjunctivitis: ["Moxifloxacin Eye Drops", "Refresh Tears"],
  "Dental Cavity": ["Ibuprofen", "Paracetamol"],
  UTI: ["Ciprofloxacin", "Cefixime"],
  Anxiety: ["Counseling", "4-7-8 Breathing"],
  Diabetes: ["Metformin", "Glimepiride"],
  Hypoglycemia: ["Glucon-D / Glucose Water"],
  "Thyroid Disorder": ["Levothyroxine"],
  "Vitamin D Deficiency": ["Vitamin D3", "Calcium"],
  "COVID-19": ["Paracetamol", "Vitamin C", "Zinc"],
  Tuberculosis: ["Consult Pulmonologist / DOTS Clinic"],
  Dehydration: ["Electral ORS"],
  "Vitamin B12 Deficiency": ["Neurobion Forte"],
  "Nerve Damage": ["Neurobion Forte"],
  Stroke: ["Call 102 / 108 Immediately"],
  Meningitis: ["Call 102 / 108 Immediately"],
  Hypothyroidism: ["Thyrox 50"],
  Hyperthyroidism: ["Consult Endocrinologist"],
  "Muscle Strain": ["Volini", "Ibuprofen", "Paracetamol"],
  Sciatica: ["Ibuprofen", "Paracetamol"],
  "Kidney Stones": ["Consult Urologist"],
  Stress: ["Counseling", "Meditation"],
  "Sleep Disorder": ["Counseling"],
  Vertigo: ["Consult ENT Specialist"],
}

// Combinatorial clinical priors: reward clinically correlated diagnostic syndromes
const COMBINATION_BOOSTS: Array<{
  requiresAll: string[]
  condition: string
  boost: number
}> = [
  { requiresAll: ["fever", "loss of smell"], condition: "COVID-19", boost: 34 },
  { requiresAll: ["fever", "loss of taste"], condition: "COVID-19", boost: 32 },
  { requiresAll: ["fever", "cough", "chills"], condition: "Flu", boost: 24 },
  { requiresAll: ["fever", "chills", "sweating"], condition: "Malaria", boost: 38 },
  { requiresAll: ["fever", "joint pain", "rash"], condition: "Dengue Fever", boost: 34 },
  { requiresAll: ["fever", "eye pain", "headache"], condition: "Dengue Fever", boost: 32 },
  { requiresAll: ["fever", "joint pain", "swelling"], condition: "Chikungunya", boost: 28 },
  { requiresAll: ["fever", "stomach pain", "loss of appetite"], condition: "Typhoid Fever", boost: 32 },
  { requiresAll: ["yellow eyes", "dark urine"], condition: "Hepatitis / Jaundice", boost: 44 },
  { requiresAll: ["lower right abdominal pain", "vomiting"], condition: "Appendicitis", boost: 40 },
  { requiresAll: ["painful urination", "fever", "back pain"], condition: "Pyelonephritis", boost: 40 },
  { requiresAll: ["painful urination", "frequent urination"], condition: "UTI", boost: 30 },
  { requiresAll: ["back pain", "painful urination"], condition: "Kidney Stones", boost: 24 },
  { requiresAll: ["headache", "nausea"], condition: "Migraine", boost: 22 },
  { requiresAll: ["fatigue", "dizziness"], condition: "Anemia", boost: 24 },
  { requiresAll: ["heartburn", "stomach pain"], condition: "GERD", boost: 22 },
  { requiresAll: ["nausea", "vomiting", "diarrhea"], condition: "Gastroenteritis", boost: 26 },
  { requiresAll: ["excessive thirst", "frequent urination"], condition: "Diabetes", boost: 30 },
  { requiresAll: ["wheezing", "shortness of breath"], condition: "Asthma", boost: 30 },
  { requiresAll: ["fever", "cough", "shortness of breath"], condition: "Pneumonia", boost: 28 },
  { requiresAll: ["stiff neck", "fever"], condition: "Meningitis", boost: 42 },
  { requiresAll: ["cough", "night sweats", "weight loss"], condition: "Tuberculosis", boost: 36 },
  { requiresAll: ["numbness", "tingling"], condition: "Vitamin B12 Deficiency", boost: 28 },
]

export interface AnalyzeClinicalInput {
  symptoms: string | string[]
  duration?: string | null
  ageGroup?: string | null
  severityHint?: "mild" | "moderate" | "severe" | null
}

export interface ClinicalConditionResult {
  name: string
  probability: number
  description: string
  severity: "mild" | "moderate" | "severe"
  medicines: string[]
  matchedSymptoms?: string[]
  recommendedTests?: string[]
  specialist?: string
}

export interface AnalyzeClinicalResponse {
  conditions: ClinicalConditionResult[]
  recommendations: string[]
  severity: "mild" | "moderate" | "severe"
  disclaimer: string
  aiStatus: string
  emergencyLevel: "none" | "warning" | "critical"
  parsedSymptoms?: string[]
  negatedSymptoms?: string[]
  followUpQuestions?: string[]
  redFlags?: string[]
  vitalsSummary?: string
}

const CLAUSE_NEGATION_REGEX =
  /(?:^|\b)(?:no|not|don't|do not|doesn't|does not|didn't|did not|haven't|have not|hasn't|without|denies|deny|denied|negative for|ruled out|neither|nor)\b/i

function extractCanonicalTermsFromClause(clause: string): string[] {
  const hits = new Set<string>()
  for (const [alias, canonical] of Object.entries(SYMPTOM_SYNONYMS)) {
    const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const re = new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, "i")
    if (re.test(clause)) hits.add(canonical)
  }
  for (const key of Object.keys(SYMPTOM_DATABASE)) {
    const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    const re = new RegExp(`(?:^|\\b)${escaped}(?:\\b|$)`, "i")
    if (re.test(clause)) hits.add(key)
  }
  return Array.from(hits)
}

function parseSymptomsWithNegations(raw: string | string[]): {
  positive: string[]
  negated: string[]
} {
  if (Array.isArray(raw)) {
    // UI chips are always affirmative unless explicitly phrased
    const pos = new Set<string>()
    const neg = new Set<string>()
    for (const item of raw) {
      const sub = parseSymptomsWithNegations(item)
      sub.positive.forEach((p) => pos.add(p))
      sub.negated.forEach((n) => neg.add(n))
    }
    return { positive: Array.from(pos), negated: Array.from(neg) }
  }

  const positive = new Set<string>()
  const negated = new Set<string>()

  // Split first by sentence / contrast boundaries, then inspect individual segments
  const clauses = raw
    .toLowerCase()
    .split(/[.,;!?\n]+|\b(?:but|however|although|except)\b/gi)
    .map((s) => s.trim())
    .filter(Boolean)

  for (const clause of clauses) {
    // Further split positive-vs-negated transitions like "fever and cough, no chest pain" or "fever without chills"
    const subSegments = clause
      .split(/\b(?=(?:no|not|without|denies|deny|denied|negative for|ruled out)\b)|\band\b/gi)
      .map((s) => s.trim())
      .filter(Boolean)

    let carryNegation = false
    for (const seg of subSegments) {
      const startsWithNeg = CLAUSE_NEGATION_REGEX.test(seg)
      // "no chest pain or shortness of breath" -> carries negation across "or"/"nor" inside the same segment
      if (startsWithNeg) {
        carryNegation = true
      } else if (!/^(?:or|nor)\b/.test(seg)) {
        // An independent segment after "and" without its own negation resets negation unless linked by "or"
        if (!CLAUSE_NEGATION_REGEX.test(seg)) carryNegation = false
      }

      const trailingAbsent = /\b(?:absent|none|negative)\s*$/i.test(seg)
      const isNegated = startsWithNeg || carryNegation || trailingAbsent
      const terms = extractCanonicalTermsFromClause(seg)

      for (const term of terms) {
        if (isNegated) {
          negated.add(term)
        } else {
          positive.add(term)
        }
      }
    }
  }

  // If a symptom was both affirmed and mentioned negated elsewhere, prefer explicit positive unless only negated
  for (const p of positive) negated.delete(p)

  return {
    positive: Array.from(positive),
    negated: Array.from(negated),
  }
}

export function normalizeSymptomInput(raw: string | string[]): string[] {
  const { positive } = parseSymptomsWithNegations(raw)
  return positive
}

function extractVitalsFromText(rawText: string): {
  tempF: number | null
  bpSys: number | null
  bpDia: number | null
  spo2: number | null
  summaryParts: string[]
  inferredSeverity: "mild" | "moderate" | "severe" | null
  additionalFlags: string[]
} {
  const summaryParts: string[] = []
  const additionalFlags: string[] = []
  let tempF: number | null = null
  let bpSys: number | null = null
  let bpDia: number | null = null
  let spo2: number | null = null
  let inferredSeverity: "mild" | "moderate" | "severe" | null = null

  const tempMatchF = /\b(9[89](?:\.\d+)?|10[0-6](?:\.\d+)?)\s*°?\s*(?:f|deg\s*f|fahrenheit)?\b/i.exec(rawText)
  const tempMatchC = /\b(3[6-9](?:\.\d+)?|4[0-2](?:\.\d+)?)\s*°?\s*(?:c|deg\s*c|celsius)\b/i.exec(rawText)

  if (tempMatchC) {
    const c = parseFloat(tempMatchC[1])
    if (c >= 36 && c <= 43) {
      tempF = Math.round((c * 9 / 5 + 32) * 10) / 10
      summaryParts.push(`Temp ${c}°C (${tempF}°F)`)
    }
  } else if (tempMatchF && /\b(temp|fever|f\b|°|deg)/i.test(rawText)) {
    const f = parseFloat(tempMatchF[1])
    if (f >= 98 && f <= 107) {
      tempF = f
      summaryParts.push(`Temp ${f}°F`)
    }
  }

  if (tempF !== null && tempF >= 102.5) {
    inferredSeverity = "severe"
    additionalFlags.push(`High measured fever (${tempF}°F): monitor hydration and seek medical assessment if unresponsive to paracetamol.`)
  } else if (tempF !== null && tempF >= 100.4) {
    inferredSeverity = "moderate"
  }

  const bpMatch = /\b(?:bp|blood pressure)?\s*[:=-]?\s*(1[3-9]\d|2[0-5]\d|8\d|9\d)\s*\/\s*([4-9]\d|1[0-5]\d)\b/i.exec(rawText)
  if (bpMatch) {
    bpSys = parseInt(bpMatch[1], 10)
    bpDia = parseInt(bpMatch[2], 10)
    summaryParts.push(`BP ${bpSys}/${bpDia} mmHg`)
    if (bpSys >= 180 || bpDia >= 120) {
      inferredSeverity = "severe"
      additionalFlags.push(`Hypertensive crisis reading (${bpSys}/${bpDia}): seek immediate physician/ER evaluation.`)
    } else if (bpSys >= 140 || bpDia >= 90) {
      inferredSeverity = inferredSeverity === "severe" ? "severe" : "moderate"
    }
  }

  const spo2Match = /\b(?:spo2|oxygen|o2|sat)\s*[:=-]?\s*(7\d|8\d|9\d|100)\s*%?\b/i.exec(rawText)
  if (spo2Match) {
    spo2 = parseInt(spo2Match[1], 10)
    summaryParts.push(`SpO2 ${spo2}%`)
    if (spo2 <= 91) {
      inferredSeverity = "severe"
      additionalFlags.push(`Low oxygen saturation (SpO2 ${spo2}%): call 102/108 or go to an emergency department immediately.`)
    } else if (spo2 <= 94) {
      inferredSeverity = inferredSeverity === "severe" ? "severe" : "moderate"
      additionalFlags.push(`Borderline oxygen level (SpO2 ${spo2}%): arrange prompt clinician evaluation.`)
    }
  }

  if (/\b(?:severe|unbearable|excruciating|extreme|worst)\b/i.test(rawText)) {
    inferredSeverity = inferredSeverity ?? "severe"
  } else if (/\b(?:mild|slight|minor)\b/i.test(rawText) && inferredSeverity === null) {
    inferredSeverity = "mild"
  }

  return { tempF, bpSys, bpDia, spo2, summaryParts, inferredSeverity, additionalFlags }
}

export function runOfflineClinicalTriage(input: AnalyzeClinicalInput): AnalyzeClinicalResponse {
  const parsed = parseSymptomsWithNegations(input.symptoms)
  const rawText = Array.isArray(input.symptoms) ? input.symptoms.join(", ") : input.symptoms
  const vitals = extractVitalsFromText(rawText)
  const emergency = detectEmergency(rawText)

  const positiveSet = new Set(parsed.positive)
  const negatedSet = new Set(parsed.negated)

  // Infer canonical symptoms directly from vitals when user gave numeric readings
  if (vitals.tempF !== null && vitals.tempF >= 99.8) positiveSet.add("fever")
  if (vitals.bpSys !== null && (vitals.bpSys >= 145 || (vitals.bpDia ?? 0) >= 95)) positiveSet.add("headache")
  if (vitals.spo2 !== null && vitals.spo2 <= 93) positiveSet.add("shortness of breath")

  const normalized = Array.from(positiveSet)
  const negatedList = Array.from(negatedSet)

  type CandidateAcc = {
    name: string
    score: number
    severity: "Mild" | "Moderate" | "Severe"
    hits: number
    matchedSymptoms: Set<string>
  }

  const scoreMap = new Map<string, CandidateAcc>()

  const upsertCandidate = (
    name: string,
    delta: number,
    sev: "Mild" | "Moderate" | "Severe",
    matchedSym?: string,
  ) => {
    const prev = scoreMap.get(name)
    if (!prev) {
      scoreMap.set(name, {
        name,
        score: delta,
        severity: sev,
        hits: matchedSym ? 1 : 0,
        matchedSymptoms: new Set(matchedSym ? [matchedSym] : []),
      })
    } else {
      prev.score += delta
      if (matchedSym && !prev.matchedSymptoms.has(matchedSym)) {
        prev.hits += 1
        prev.matchedSymptoms.add(matchedSym)
      }
      if (sev === "Severe" || (sev === "Moderate" && prev.severity === "Mild")) {
        prev.severity = sev
      }
    }
  }

  // 1. Symptom-level baseline contributions
  for (const sym of normalized) {
    const profile = SYMPTOM_DATABASE[sym]
    if (!profile) continue
    profile.conditions.forEach((cond, idx) => {
      const basePoints = Math.max(10, 26 - idx * 4)
      const sev = profile.severity[idx] ?? "Moderate"
      upsertCandidate(cond, basePoints, sev, sym)
    })
  }

  // 2. Disease specificity, hallmark coverage & negation penalties
  for (const [diseaseName, profile] of Object.entries(DISEASE_CLINICAL_PROFILES)) {
    const matchedHallmarks = profile.hallmarks.filter((h) => positiveSet.has(h))
    const matchedSupport = profile.supporting.filter((s) => positiveSet.has(s))
    const totalMatched = [...matchedHallmarks, ...matchedSupport]

    if (totalMatched.length > 0) {
      const hallmarkRatio = matchedHallmarks.length / Math.max(1, profile.hallmarks.length)
      const specificityBonus = Math.round(hallmarkRatio * 34 + matchedHallmarks.length * 10 + matchedSupport.length * 5)
      const sevCap =
        profile.severity === "severe" ? "Severe" : profile.severity === "moderate" ? "Moderate" : "Mild"
      for (const m of totalMatched) {
        upsertCandidate(diseaseName, 0, sevCap, m)
      }
      const entry = scoreMap.get(diseaseName)
      if (entry) entry.score += specificityBonus
    }

    // Penalize candidates whose key hallmark symptoms were explicitly denied
    const negatedHallmarks = profile.hallmarks.filter((h) => negatedSet.has(h))
    if (negatedHallmarks.length > 0) {
      const target = scoreMap.get(diseaseName)
      if (target) {
        target.score -= negatedHallmarks.length * 18
      }
    }
  }

  // 3. Syndrome combination boosts
  for (const rule of COMBINATION_BOOSTS) {
    if (rule.requiresAll.every((k) => positiveSet.has(k))) {
      const sev =
        DISEASE_CLINICAL_PROFILES[rule.condition]?.severity === "severe"
          ? "Severe"
          : DISEASE_CLINICAL_PROFILES[rule.condition]?.severity === "mild"
            ? "Mild"
            : "Moderate"
      const target = scoreMap.get(rule.condition)
      if (target) {
        target.score += rule.boost
      } else {
        scoreMap.set(rule.condition, {
          name: rule.condition,
          score: 36 + rule.boost,
          severity: sev,
          hits: rule.requiresAll.length,
          matchedSymptoms: new Set(rule.requiresAll),
        })
      }
    }
  }

  // 4. Duration, Vitals & Age clinical weighting
  const isProlonged = input.duration === "4-7-days" || input.duration === "over-week"
  const isPediatric = input.ageGroup === "pediatric"
  const isSenior = input.ageGroup === "senior"

  if (isProlonged) {
    for (const chronic of ["Typhoid Fever", "Tuberculosis", "Bronchitis", "Sinusitis", "GERD", "Anemia", "UTI"]) {
      const t = scoreMap.get(chronic)
      if (t) t.score += 12
    }
  }
  if (vitals.tempF !== null && vitals.tempF >= 102.5) {
    for (const highFeverDisease of ["Dengue Fever", "Malaria", "Typhoid Fever", "Pneumonia", "Pyelonephritis"]) {
      const t = scoreMap.get(highFeverDisease)
      if (t) t.score += 14
    }
  }
  if (vitals.bpSys !== null && vitals.bpSys >= 150) {
    upsertCandidate("Hypertension", 48, "Moderate")
  }
  if (vitals.spo2 !== null && vitals.spo2 <= 92) {
    for (const hypoxic of ["Pneumonia", "Asthma", "COPD"]) {
      const t = scoreMap.get(hypoxic)
      if (t) t.score += 24
    }
  }

  // Suppress false cardiac emergency suggestion if chest pain was explicitly negated unless strong alternative triad
  if (negatedSet.has("chest pain")) {
    const ha = scoreMap.get("Heart Attack")
    if (ha) ha.score -= 35
    const ang = scoreMap.get("Angina")
    if (ang) ang.score -= 30
  }

  const ranked = Array.from(scoreMap.values())
    .filter((c) => c.score > 12)
    .sort((a, b) => b.score - a.score || b.hits - a.hits)
    .slice(0, 4)

  // Calibrate relative clinical probabilities so top matches distribute meaningfully (32% - 92%)
  const topScore = ranked[0]?.score ?? 60

  const conditions: ClinicalConditionResult[] =
    ranked.length > 0
      ? ranked.map((c, idx) => {
          const prof = DISEASE_CLINICAL_PROFILES[c.name]
          let meds = [...(prof?.medicines || CONDITION_MEDICINES[c.name] || [])]
          if (isPediatric) {
            meds = meds.filter((m) => !/aspirin|disprin|ibuprofen|ciprofloxacin/i.test(m))
            if (!meds.includes("Electral ORS") && /fever|flu|cold|gastro|dengue|typhoid|malaria/i.test(c.name)) {
              meds.push("Electral ORS")
            }
          }

          let severity: "mild" | "moderate" | "severe" =
            (isSenior || isProlonged) && c.severity === "Mild" ? "moderate" : (c.severity.toLowerCase() as "mild" | "moderate" | "severe")

          if (idx === 0 && (vitals.inferredSeverity === "severe" || input.severityHint === "severe")) {
            severity = "severe"
          } else if (idx === 0 && input.severityHint === "moderate" && severity === "mild") {
            severity = "moderate"
          }

          // Evidence-calibrated probability scaled against top likelihood + hallmark support
          const relativeStrength = c.score / Math.max(1, topScore)
          const evidenceFloor = Math.min(84, 42 + c.hits * 11 + (idx === 0 ? 10 : 0))
          const rawProb =
            idx === 0
              ? Math.max(evidenceFloor, Math.min(91, Math.round(52 + c.score * 0.34)))
              : Math.min(82, Math.max(24, Math.round(evidenceFloor * (0.68 + relativeStrength * 0.28))))

          return {
            name: c.name,
            probability: Math.max(22, Math.min(92, rawProb)),
            description:
              prof?.description ||
              `${c.name} pattern identified from your symptoms (${Array.from(c.matchedSymptoms).join(", ")}); confirm with a qualified clinician.`,
            severity,
            medicines: meds,
            matchedSymptoms: Array.from(c.matchedSymptoms),
            recommendedTests: prof ? [...prof.recommendedTests] : ["CBC / Baseline Physician Exam"],
            specialist: prof?.specialist || "General Physician",
          }
        })
      : [
          {
            name: "Non-Specific Malaise / Early Viral Syndrome",
            probability: 54,
            description:
              "Your input describes early or non-specific symptoms without a clear multi-symptom signature yet. Monitor closely, hydrate, and re-check if new signs appear.",
            severity: isProlonged || isSenior ? "moderate" : "mild",
            medicines: isPediatric ? ["Electral ORS"] : ["Paracetamol", "Electral ORS"],
            matchedSymptoms: normalized,
            recommendedTests: ["Monitor Temperature & Hydration; CBC if Fever Develops"],
            specialist: "General Physician",
          },
        ]

  // Guarantee strict monotonically non-increasing probabilities across displayed cards
  for (let i = 1; i < conditions.length; i++) {
    if (conditions[i].probability >= conditions[i - 1].probability) {
      conditions[i].probability = Math.max(20, conditions[i - 1].probability - 6)
    }
  }

  const sevRank = { mild: 1, moderate: 2, severe: 3 } as const
  let overallSeverity: "mild" | "moderate" | "severe" = conditions.reduce(
    (worst, c) => (sevRank[c.severity] > sevRank[worst] ? c.severity : worst),
    "mild" as "mild" | "moderate" | "severe",
  )
  if (emergency.level === "critical" || vitals.inferredSeverity === "severe" || input.severityHint === "severe") {
    overallSeverity = "severe"
  } else if ((emergency.level === "warning" || input.severityHint === "moderate") && overallSeverity === "mild") {
    overallSeverity = "moderate"
  }

  const effectiveEmergencyLevel: "none" | "warning" | "critical" =
    emergency.level === "critical" || (vitals.spo2 !== null && vitals.spo2 <= 91) || (vitals.bpSys !== null && vitals.bpSys >= 180)
      ? "critical"
      : emergency.level === "warning" || vitals.inferredSeverity === "severe"
        ? "warning"
        : "none"

  const recs = new Set<string>()
  if (effectiveEmergencyLevel === "critical") {
    recs.add("Red-flag symptoms or critical vitals detected: call 102 (Ambulance) or 108 (Emergency Services) immediately")
  }
  for (const vFlag of vitals.additionalFlags) {
    recs.add(vFlag)
  }
  if (conditions.some((c) => c.name === "Dengue Fever")) {
    recs.add("Dengue caution: strictly avoid Ibuprofen, Aspirin, Diclofenac, or Nimesulide due to bleeding risk; use Paracetamol only if cleared by a doctor")
  }
  if (isPediatric) {
    recs.add("Pediatric safety: avoid Aspirin in under-18s and confirm weight-based dosing with a pediatrician")
  }
  if (isSenior) {
    recs.add("Senior caution: avoid overlapping NSAIDs if you have hypertension, diabetes, or kidney disease")
  }
  if (isProlonged) {
    recs.add("Symptoms lasting 4+ days warrant an in-person clinical exam and baseline lab panel (CBC / urine / culture)")
  }
  recs.add("Maintain adequate hydration (water or Electral ORS) and track temperature & symptom changes every 6 hours")
  if (conditions[0]?.specialist) {
    recs.add(`Recommended Specialist: Book a consultation with a ${conditions[0].specialist} if symptoms persist or worsen`)
  }

  // Targeted follow-up questions for top differentials
  const followUps: string[] = []
  for (const cond of conditions.slice(0, 3)) {
    const q = DISEASE_CLINICAL_PROFILES[cond.name]?.followUpQuestion
    if (q && !followUps.includes(q)) followUps.push(q)
  }
  if (followUps.length === 0) {
    followUps.push("Have you measured your temperature or blood pressure today?", "Did symptoms begin suddenly or build gradually over several days?")
  }

  const redFlags = [
    "Difficulty breathing, chest pain, or SpO2 dropping below 94%",
    "Persistent vomiting preventing oral fluid intake for over 12 hours",
    "Confusion, extreme drowsiness, stiff neck, or fainting spells",
    "High fever lasting > 3 days, gum/nose bleeding, or yellow discoloration of eyes",
  ]

  return {
    conditions,
    recommendations: Array.from(recs),
    severity: overallSeverity,
    disclaimer:
      "Generated by AI Doctor Assistance Clinical Engine for informational triage only — always confirm with a qualified clinician. Emergencies: 102 / 108.",
    aiStatus: "Offline Clinical Intelligence Engine (Zero-API Local Reasoning Active)",
    emergencyLevel: effectiveEmergencyLevel,
    parsedSymptoms: normalized,
    negatedSymptoms: negatedList,
    followUpQuestions: followUps,
    redFlags,
    vitalsSummary: vitals.summaryParts.length > 0 ? vitals.summaryParts.join(" • ") : undefined,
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
  const historyText = history
    .filter((h) => h.role !== "assistant" && h.type !== "bot")
    .slice(-4)
    .map((h) => h.content || "")
    .join(" ")
    .toLowerCase()

  const hasExplicitClinicalTermInCurrent =
    /\b(fever|temp|temperature|bukhar|cough|cold|chills|shiver|sweat|ache|pain|headache|migraine|nausea|vomit|diarrhea|loose motion|constipat|bloat|heartburn|acid|rash|itch|dizzy|vertigo|fatigue|tired|weak|sore throat|breath|wheez|chest|ear|eye|yellow|urine|urination|peeing|swelling|numb|tingl|palpitation|stiff neck|thirst|weight|appetite|dengue|malaria|typhoid|uti|stone|jaundice|bp|blood pressure|sugar|glucose|spo2)\b/.test(
      lower,
    )

  const combined = hasExplicitClinicalTermInCurrent ? `${lower} ${historyText}`.trim() : `${historyText} ${lower}`.trim()

  const emergency = detectEmergency(clean)
  if (emergency.level === "critical") {
    return {
      response: [
        "🚨 **Urgent Emergency Guidance**",
        "",
        `Detected urgent warning signs (${emergency.keywords.join(", ")}). Please treat this as an emergency:`,
        "- Call **102** (Ambulance) or **108** (Emergency Services) immediately.",
        "- Sit upright or rest comfortably; do **not** drive yourself to the hospital.",
        "- Keep a list of your regular medications and any known drug allergies ready for paramedics.",
        "",
        "Please seek urgent emergency evaluation right now.",
      ].join("\n"),
      followUps: ["Show emergency contacts 102 / 108", "Are you with someone who can assist?", "What happens while waiting for the ambulance?"],
      aiStatus: "Offline Clinical Intelligence Engine",
    }
  }

  const matchedMedicines = searchMedicines(clean).slice(0, 3)

  // Only enter Diabetes / BP specialized branch if actively discussing glucose/BP metrics (not merely saying "no diabetes" or unrelated symptoms)
  const isSugarFocused =
    /\b(sugar|glucose|hba1c|glucometer|metformin|insulin|hypoglycemia)\b/.test(lower) &&
    !/\bno\s+(?:diabetes|sugar)\b/.test(lower)
  if (isSugarFocused) {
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

  const isBpFocused =
    /\b(blood pressure|bp\b|hypertension|amlodipine|telma|systolic|diastolic)\b/.test(lower) &&
    !/\bnormal bp\b|\bno\s+(?:bp|hypertension)\b/.test(lower)
  if (isBpFocused) {
    return {
      response: [
        "❤️ **Blood Pressure Assessment**",
        "",
        "- Rest quietly for 10 minutes before taking a repeat reading with the cuff at heart level.",
        "- **Do not double-dose or abruptly stop** regular antihypertensives (e.g., Amlodipine, Telmisartan/Losartan) without clinician guidance.",
        "- **Seek 102/108 care** if systolic BP exceeds 180/120 with headache, vision blur, chest pain, or unilateral numbness.",
        "",
        "**Follow-up:** What is your latest systolic/diastolic reading, and do you have a headache or dizziness?",
      ].join("\n"),
      followUps: ["BP is 150/95 with mild headache", "Safe pain reliever with high BP?", "Book Cardiologist"],
      aiStatus: "Offline Clinical Intelligence Engine",
    }
  }

  if (/\b(mental|anxiety|stress|panic|depress|sad|overwhelm)\b/.test(lower) && !hasExplicitClinicalTermInCurrent) {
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

  const triage = runOfflineClinicalTriage({
    symptoms: combined,
    duration: /\b(week|7 days|10 days|month)\b/.test(combined)
      ? "over-week"
      : /\b(4 days|5 days|6 days)\b/.test(combined)
        ? "4-7-days"
        : /\b(2 days|3 days)\b/.test(combined)
          ? "2-3-days"
          : "today",
    ageGroup: /\b(child|kid|baby|son|daughter|pediatric)\b/.test(combined)
      ? "pediatric"
      : /\b(6[0-9]|7[0-9]|8[0-9]|senior|elderly|grand)\b/.test(combined)
        ? "senior"
        : "adult",
  })

  const top = triage.conditions[0]
  const alt = triage.conditions[1]
  const medNotes =
    matchedMedicines.length > 0
      ? matchedMedicines.map((m) => `**${m.name} (${m.brand})** — ${m.dosage} (${m.prescriptionRequired ? "Rx" : "OTC"})`)
      : (top?.medicines || []).slice(0, 3).map((m) => `**${m}**`)

  const durationAck =
    /\b\d+\s*(day|days|hr|hour|hours|week|weeks)\b/.exec(clean)?.[0]
      ? `Noting your symptom timeline (${/\b\d+\s*(day|days|hr|hour|hours|week|weeks)\b/.exec(clean)?.[0]}): `
      : ""

  const testsLine =
    top?.recommendedTests && top.recommendedTests.length > 0
      ? `\n**Suggested Diagnostic Tests:** ${top.recommendedTests.join(", ")}`
      : ""

  const vitalsLine = triage.vitalsSummary ? `\n**Noted Vitals:** ${triage.vitalsSummary}` : ""

  return {
    response: [
      `🩺 **Clinical Impression (${triage.severity.toUpperCase()} Priority):**`,
      `${durationAck}Your symptoms align most closely with **${top.name}** (${top.probability}% alignment)${alt ? `, with **${alt.name}** (${alt.probability}%) also in the differential` : ""}.${vitalsLine}`,
      "",
      `**About ${top.name}:** ${top.description}${testsLine}`,
      "",
      "**Actionable Care Plan:**",
      ...triage.recommendations.slice(0, 3).map((r) => `- ${r}`),
      ...(medNotes.length > 0 ? ["", "**Commonly Referenced Options (Verify With Doctor/Pharmacist):**", ...medNotes.map((m) => `- ${m}`)] : []),
      "",
      `**Red Flags (Call 102 / 108):** ${(triage.redFlags || []).slice(0, 2).join("; ")}.`,
      "",
      "**Targeted Follow-Up:**",
      ...(triage.followUpQuestions || []).slice(0, 2).map((q, idx) => `${idx + 1}. ${q}`),
    ].join("\n"),
    followUps: [
      ...(triage.followUpQuestions || []).slice(0, 2),
      `Which tests check for ${top.name}?`,
      `Should I consult a ${top.specialist || "General Physician"}?`,
    ].slice(0, 3),
    aiStatus: "Offline Clinical Intelligence Engine (Zero-API Reasoning)",
  }
}

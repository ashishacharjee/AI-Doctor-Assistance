import {
  medicineDatabase,
  searchMedicineByBarcode,
  searchMedicines,
  searchMedicinesAsync,
  type Medicine,
} from "@/lib/medicine-database"

export interface ScoredMedicineMatch {
  medicine: Medicine
  score: number
  confidence: number
  matchedTerms: string[]
  reasons: string[]
}

export interface MedicineMatchResult {
  best: ScoredMedicineMatch | null
  candidates: ScoredMedicineMatch[]
  extractedTerms: string[]
  ocrText: string
}

export interface FrameQuality {
  ok: boolean
  brightness: number
  variance: number
  sharpness: number
  reason?: string
}

export interface ScanPipelineResult {
  best: ScoredMedicineMatch | null
  candidates: ScoredMedicineMatch[]
  ocrText: string
  ocrConfidence: number
  detectedCode: string | null
  detectedFormat: string | null
  matchedVia: string
  passUsed: string
}

export interface TesseractWorkerLike {
  recognize: (
    image: string | HTMLCanvasElement,
    options?: Record<string, unknown>,
  ) => Promise<{ data?: { text?: string; confidence?: number } }>
  setParameters?: (params: Record<string, unknown>) => Promise<unknown>
  terminate: () => Promise<unknown>
}

interface DetectedBarcodeLike {
  rawValue?: string
  format?: string
}

interface BarcodeDetectorCtorLike {
  new (options?: { formats?: string[] }): {
    detect: (source: ImageBitmapSource) => Promise<DetectedBarcodeLike[]>
  }
  getSupportedFormats?: () => Promise<string[]>
}

export const ALL_BARCODE_FORMATS = [
  "ean_13",
  "ean_8",
  "upc_a",
  "upc_e",
  "code_128",
  "code_39",
  "itf",
  "codabar",
  "qr_code",
  "data_matrix",
] as const

// Noise / boilerplate vocabulary printed on nearly every strip or bottle that must NEVER identify a drug
const PACKAGING_NOISE_WORDS = new Set([
  "tablet", "tablets", "tab", "tabs", "capsule", "capsules", "cap", "caps",
  "syrup", "suspension", "oral", "solution", "drops", "drop", "cream",
  "ointment", "gel", "lotion", "spray", "inhaler", "powder", "sachet",
  "injection", "vial", "amp", "ampoule", "strip", "strips", "blister", "pack",
  "coated", "uncoated", "film", "enteric", "sustained", "extended", "prolonged",
  "modified", "bilayered", "dispersible", "chewable", "effervescent", "sugar",
  "free", "release", "composition", "each", "contains", "equivalent", "eq",
  "excipients", "qs", "colour", "color", "approved", "titanium", "dioxide",
  "lake", "sunset", "yellow", "red", "quinolone", "quinoline", "ferric", "oxide",
  "ip", "bp", "usp", "nf", "ph", "eur",
  "dosage", "dose", "directed", "physician", "doctor", "medical", "practitioner",
  "registered", "trademark", "tm", "rx", "schedule", "warning", "caution",
  "not", "sold", "without", "retail", "prescription", "keep", "out", "reach",
  "children", "store", "below", "above", "cool", "dry", "dark", "place",
  "protect", "light", "moisture", "heat", "temperature", "do", "exceed",
  "batch", "bno", "lot", "mfg", "mfd", "exp", "expiry", "date", "mrp", "rs",
  "inr", "incl", "inclusive", "all", "taxes", "per", "for", "the", "and",
  "with", "from", "into", "use", "only", "external", "internal", "shake",
  "well", "before", "after", "food", "water", "milk", "day", "daily", "once",
  "twice", "thrice", "times", "morning", "night", "bedtime", "adult", "adults",
  "child", "paediatric", "pediatric", "relief", "pain", "fever", "headache",
  "body", "ache", "cold", "cough", "flu", "acidity", "gas", "heartburn",
  "allergy", "infection", "bacterial", "inflammation", "swelling", "india",
  "indian", "manufactured", "marketed", "distributed", "ltd", "pvt", "limited",
  "inc", "corp", "pharma", "pharmaceutical", "pharmaceuticals", "labs",
  "laboratories", "healthcare", "health", "care", "lifesciences", "life",
  "sciences", "biotech", "therapeutics", "medicare", "medicine", "medicines",
  "mg", "mcg", "ug", "ml", "gm", "g", "iu", "w", "v", "strength",
])

const FORM_KEYWORDS: Record<string, string[]> = {
  tablet: ["tablet", "tablets", "tab", "tabs"],
  capsule: ["capsule", "capsules", "cap", "caps"],
  syrup: ["syrup", "suspension", "elixir", "liquid", "oral suspension"],
  injection: ["injection", "inj", "vial", "ampoule"],
  cream: ["cream", "ointment", "salve"],
  gel: ["gel", "topical gel"],
  lotion: ["lotion", "emulsion"],
  drops: ["drops", "eye drops", "ear drops", "nasal drops"],
  inhaler: ["inhaler", "rotacap", "rotacaps", "respules"],
  powder: ["powder", "sachet", "granules"],
  spray: ["spray", "nasal spray"],
}

// Chemical salt & INN equivalence groups
const SALT_EQUIVALENCES: Record<string, string> = {
  acetaminophen: "paracetamol",
  paracetamolum: "paracetamol",
  paracetmol: "paracetamol",
  paracetomol: "paracetamol",
  paracitamol: "paracetamol",
  paracelamol: "paracetamol",
  amoxycillin: "amoxicillin",
  amoxicilin: "amoxicillin",
  amoxiciline: "amoxicillin",
  clavulanic: "clavulanate",
  clavulanate: "clavulanate",
  clavulanicacid: "clavulanate",
  ibuprophen: "ibuprofen",
  ibuprufen: "ibuprofen",
  pantaprazole: "pantoprazole",
  pantoprazol: "pantoprazole",
  omeprazol: "omeprazole",
  rabeprazol: "rabeprazole",
  esomeprazol: "esomeprazole",
  azithromicin: "azithromycin",
  azithromycine: "azithromycin",
  levocetrizine: "levocetirizine",
  cetrizine: "cetirizine",
  cetirizin: "cetirizine",
  domperidon: "domperidone",
  metformine: "metformin",
  atorvastatine: "atorvastatin",
  rosuvastatine: "rosuvastatin",
  diclofenac: "diclofenac",
  aceclofenac: "aceclofenac",
  serratiopeptidase: "serratiopeptidase",
  chlorthalidone: "chlorthalidone",
  chlorpheniramine: "chlorpheniramine",
  phenylephrine: "phenylephrine",
  acetylsalicylic: "aspirin",
  fexofenadine: "fexofenadine",
  montelukast: "montelukast",
  telmisartan: "telmisartan",
  amlodipine: "amlodipine",
  glimepiride: "glimepiride",
  calcium: "calcium",
  cholecalciferol: "vitamind3",
  cyanocobalamin: "vitaminb12",
  ascorbic: "vitaminc",
  sulphate: "sulfate",
  aluminium: "aluminum",
}

// Common Indian pharmacy brand-to-molecule expansion when only brand face is visible in frame
const INDIAN_BRAND_ALIASES: Record<string, string[]> = {
  clavam: ["amoxicillin", "clavulanate", "augmentin"],
  moxikind: ["amoxicillin", "clavulanate", "augmentin"],
  mox: ["amoxicillin"],
  novamox: ["amoxicillin"],
  azee: ["azithromycin"],
  azithral: ["azithromycin"],
  zifi: ["cefixime"],
  taxim: ["cefixime"],
  mahacef: ["cefixime"],
  pantop: ["pantoprazole"],
  pantocid: ["pantoprazole"],
  omez: ["omeprazole"],
  razo: ["rabeprazole"],
  rabeloc: ["rabeprazole"],
  aciloc: ["ranitidine"],
  rantac: ["ranitidine"],
  zinetac: ["ranitidine"],
  ecosprin: ["aspirin"],
  disprin: ["aspirin"],
  stamlo: ["amlodipine"],
  amlong: ["amlodipine"],
  telma: ["telmisartan"],
  telmikind: ["telmisartan"],
  storvas: ["atorvastatin"],
  atorlip: ["atorvastatin"],
  atorva: ["atorvastatin"],
  rosuvas: ["rosuvastatin"],
  crestor: ["rosuvastatin"],
  glimestar: ["glimepiride"],
  amaryl: ["glimepiride"],
  glycomet: ["metformin"],
  gluconorm: ["metformin"],
  zyrtec: ["cetirizine"],
  okacet: ["cetirizine"],
  cetzine: ["cetirizine"],
  alerid: ["cetirizine"],
  levocet: ["levocetirizine"],
  xyzal: ["levocetirizine"],
  montair: ["montelukast"],
  montek: ["montelukast"],
  allegra: ["fexofenadine"],
  dolo: ["paracetamol"],
  crocin: ["paracetamol"],
  calpol: ["paracetamol"],
  pacimol: ["paracetamol"],
  brufen: ["ibuprofen"],
  combiflam: ["ibuprofen", "paracetamol"],
  zerodol: ["aceclofenac"],
  hifenac: ["aceclofenac"],
  saridon: ["paracetamol", "caffeine"],
  flexon: ["ibuprofen", "paracetamol"],
  sumo: ["nimesulide", "paracetamol"],
  nicip: ["nimesulide", "paracetamol"],
  ultracet: ["tramadol", "paracetamol"],
  myoril: ["thiocolchicoside"],
  chymoral: ["trypsin", "chymotrypsin"],
  pregalin: ["pregabalin", "vitaminb12"],
  voveran: ["diclofenac"],
  omnigel: ["diclofenac"],
  meftal: ["mefenamic"],
  asthalin: ["salbutamol"],
  budecort: ["budesonide"],
  seroflo: ["fluticasone", "salmeterol"],
  duolin: ["ipratropium", "levosalbutamol"],
  mucinac: ["acetylcysteine"],
  ascoril: ["dextromethorphan", "levosalbutamol"],
  nasivion: ["oxymetazoline"],
  otrivin: ["oxymetazoline"],
  flomist: ["fluticasone"],
  duonase: ["azelastine", "fluticasone"],
  cheston: ["cetirizine", "paracetamol", "phenylephrine"],
  solvin: ["paracetamol", "phenylephrine"],
  wikoryl: ["paracetamol", "phenylephrine"],
  bilasure: ["bilastine"],
  atarax: ["hydroxyzine"],
  uprise: ["vitamind3", "cholecalciferol"],
  calcirol: ["vitamind3", "cholecalciferol"],
  caldikind: ["vitamind3", "calcium"],
  shelcal: ["calcium"],
  supradyn: ["multivitamin"],
  revital: ["multivitamin"],
  orofer: ["iron", "folic"],
  autrin: ["iron", "folic"],
  folvite: ["folic"],
  cobadex: ["vitaminb12", "mecobalamin"],
  neurobion: ["vitaminb12"],
  becosules: ["vitamin", "vitaminb12"],
  limcee: ["vitaminc"],
  celin: ["vitaminc"],
  electral: ["electrolyte", "ors"],
  flagyl: ["metronidazole"],
  metrogyl: ["metronidazole"],
  ciplox: ["ciprofloxacin"],
  cifran: ["ciprofloxacin"],
  norflox: ["norfloxacin"],
  advent: ["amoxicillin", "clavulanate"],
  cefakind: ["cefuroxime"],
  ceftum: ["cefuroxime"],
  monocef: ["cefpodoxime"],
  zanocin: ["ofloxacin"],
  levoflox: ["levofloxacin"],
  zentel: ["albendazole"],
  fluvir: ["oseltamivir"],
  pantosec: ["pantoprazole", "domperidone"],
  rabekind: ["rabeprazole", "domperidone"],
  cyra: ["rabeprazole", "domperidone"],
  nexpro: ["esomeprazole", "domperidone"],
  gaviscon: ["alginate", "antacid"],
  eno: ["antacid"],
  econorm: ["saccharomyces"],
  vizylac: ["probiotic"],
  udiliv: ["ursodeoxycholic"],
  ondem: ["ondansetron"],
  vomikind: ["ondansetron"],
  drotin: ["drotaverine"],
  telvas: ["telmisartan"],
  cilacar: ["cilnidipine"],
  olmezest: ["olmesartan"],
  metolar: ["metoprolol"],
  seloken: ["metoprolol"],
  prolomet: ["metoprolol"],
  lasix: ["furosemide"],
  aldactone: ["spironolactone"],
  clopivas: ["clopidogrel"],
  deplatt: ["clopidogrel"],
  tonact: ["atorvastatin"],
  sorbitrate: ["isosorbide"],
  nikoran: ["nicorandil"],
  galvus: ["vildagliptin", "metformin"],
  janumet: ["sitagliptin", "metformin"],
  istamet: ["sitagliptin", "metformin"],
  jardiance: ["empagliflozin"],
  forxiga: ["dapagliflozin"],
  volibo: ["voglibose"],
  thyronorm: ["levothyroxine"],
  eltroxin: ["levothyroxine"],
  lulifin: ["luliconazole"],
  itmac: ["itraconazole"],
  candiforce: ["itraconazole"],
  betnovate: ["betamethasone"],
  moxicip: ["moxifloxacin"],
  tobrex: ["tobramycin"],
  systane: ["lubricant"],
  alkasol: ["citrate"],
  citralka: ["citrate"],
  vertin: ["betahistine"],
  lariago: ["chloroquine"],
  gelusil: ["antacid"],
  digene: ["antacid"],
}

const SALT_NOISE = new Set([
  "acid", "sodium", "potassium", "hydrochloride", "hcl", "maleate", "fumarate",
  "tartrate", "succinate", "mesylate", "besylate", "dihydrate", "trihydrate",
  "monohydrate", "anhydrous", "bp", "ip", "usp", "extended", "sustained",
  "with", "and", "plus", "vitamin", "vitamins", "mineral", "extract",
])

function canonicalizeToken(tok: string): string {
  const lower = tok.toLowerCase().trim()
  return SALT_EQUIVALENCES[lower] || lower
}

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/(\d)\s*[oO](?=\s*(mg|mcg|ml|g|iu|\b))/g, "$10")
    .replace(/\b[oO](?=\d{1,3}\s*(mg|mcg|ml))/g, "0")
    .replace(/[+/_,.;:()[\]{}"'`~*]+/g, " ")
    .replace(/-/g, " ")
    .replace(/\s+/g, " ")
    .trim()
}

// Generate OCR confusion-repaired variants for alphanumeric foil/strip misreads (1<->l/i, 0<->o, rn<->m, vv<->w, cl<->d)
function generateOcrTokenVariants(token: string): string[] {
  const lower = token.toLowerCase()
  const out = new Set<string>([lower, canonicalizeToken(lower)])
  if (lower.length >= 4 && /[0158]/.test(lower) && /[a-z]/i.test(lower)) {
    const alphaFixed = lower
      .replace(/0/g, "o")
      .replace(/1/g, "l")
      .replace(/5/g, "s")
      .replace(/8/g, "b")
    out.add(alphaFixed)
    out.add(canonicalizeToken(alphaFixed))
    const iFixed = lower.replace(/1/g, "i").replace(/0/g, "o")
    out.add(iFixed)
    out.add(canonicalizeToken(iFixed))
  }
  const ligatureSubs: [RegExp, string][] = [
    [/rn/g, "m"],
    [/vv/g, "w"],
    [/cl/g, "d"],
    [/ii/g, "u"],
    [/li/g, "h"],
  ]
  for (const [pat, rep] of ligatureSubs) {
    if (pat.test(lower)) {
      const fixed = lower.replace(pat, rep)
      out.add(fixed)
      out.add(canonicalizeToken(fixed))
    }
  }
  return Array.from(out)
}

function boundedLevenshtein(a: string, b: string): number {
  if (a === b) return 0
  const la = a.length
  const lb = b.length
  const maxDiff = Math.max(la, lb) >= 10 ? 4 : 3
  if (Math.abs(la - lb) > maxDiff) return Math.abs(la - lb)
  const dp = Array.from({ length: la + 1 }, () => new Array<number>(lb + 1).fill(0))
  for (let i = 0; i <= la; i++) dp[i][0] = i
  for (let j = 0; j <= lb; j++) dp[0][j] = j
  for (let i = 1; i <= la; i++) {
    for (let j = 1; j <= lb; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost)
    }
  }
  return dp[la][lb]
}

function stringSimilarity(a: string, b: string): number {
  const maxLen = Math.max(a.length, b.length)
  if (maxLen === 0) return 0
  return 1 - boundedLevenshtein(a, b) / maxLen
}

function extractStrengthNumbers(text: string): {
  explicitUnits: string[]
  allNumbers: string[]
} {
  const repaired = text
    .replace(/(\d)[oO](\b|mg|mcg|ml|g)/gi, "$10$2")
    .replace(/(\d)S0(\b|mg|ml)/gi, "$150$2")
  const explicitUnits = new Set<string>()
  const allNumbers = new Set<string>()

  const unitRe = /\b(\d{1,4}(?:\.\d{1,2})?)\s*(mg|mcg|ug|ml|gm|g|iu|%)/gi
  let m: RegExpExecArray | null
  while ((m = unitRe.exec(repaired)) !== null) {
    explicitUnits.add(m[1])
    allNumbers.add(m[1])
  }

  const slashRe = /\b(\d{1,4})\s*\/\s*(\d{1,4})\b/g
  while ((m = slashRe.exec(repaired)) !== null) {
    allNumbers.add(m[1])
    allNumbers.add(m[2])
  }

  const numRe = /\b(\d{1,4})\b/g
  while ((m = numRe.exec(repaired)) !== null) {
    const val = Number(m[1])
    if (val > 0 && val <= 2000 && !(val >= 2020 && val <= 2040)) {
      allNumbers.add(m[1])
    }
  }

  return {
    explicitUnits: Array.from(explicitUnits),
    allNumbers: Array.from(allNumbers),
  }
}

interface IndexedMedicine {
  med: Medicine
  normName: string
  compactName: string
  normBrand: string
  brandIsManufacturer: boolean
  nameTokens: string[]
  brandTokens: string[]
  genericSalts: string[]
  strengthNumbers: string[]
  normForm: string
  manufacturerTokens: string[]
}

const catalogIndexCache = new WeakMap<Medicine[], IndexedMedicine[]>()

function splitSalts(genericName: string): string[] {
  const rawParts = genericName
    .toLowerCase()
    .split(/\s*(?:\+|\/|&|,|\band\b|\bwith\b)\s*/i)
    .map((p) => p.replace(/[^a-z0-9\s]/g, " ").trim())
    .filter(Boolean)

  const salts: string[] = []
  for (const part of rawParts) {
    const words = part
      .split(/\s+/)
      .filter((w) => w.length >= 3 && !SALT_NOISE.has(w))
      .map(canonicalizeToken)
    if (words.length > 0) {
      salts.push(words[0])
      for (const w of words.slice(1)) {
        if (w.length >= 4 && !salts.includes(w)) salts.push(w)
      }
    }
  }
  return Array.from(new Set(salts))
}

function getIndexedCatalog(catalog: Medicine[]): IndexedMedicine[] {
  const cached = catalogIndexCache.get(catalog)
  if (cached) return cached

  const indexed = catalog.map((med): IndexedMedicine => {
    const normName = normalizeText(med.name)
    const compactName = normName.replace(/\s+/g, "")
    const normBrand = normalizeText(med.brand)
    const normManuf = normalizeText(med.manufacturer)
    const brandIsManufacturer =
      Boolean(normBrand && normManuf) &&
      (normManuf.includes(normBrand) || normBrand.includes(normManuf))

    const nameTokens = normName
      .split(" ")
      .filter((t) => t.length >= 2 && !PACKAGING_NOISE_WORDS.has(t) && !/^\d+$/.test(t))
      .map(canonicalizeToken)

    const brandTokens = normBrand
      .split(" ")
      .filter((t) => t.length >= 3 && !PACKAGING_NOISE_WORDS.has(t) && !/^\d+$/.test(t))
      .map(canonicalizeToken)

    const genericSalts = splitSalts(med.genericName)
    // Include paracetamol <-> acetaminophen reciprocity
    if (genericSalts.includes("paracetamol") && !genericSalts.includes("acetaminophen")) {
      // already normalized to paracetamol
    }

    const { allNumbers } = extractStrengthNumbers(
      `${med.strength} ${med.name.match(/\b\d{1,4}\b/g)?.join(" ") || ""}`,
    )

    const normForm = normalizeText(med.form)
    const manufacturerTokens = normManuf
      .split(" ")
      .filter((t) => t.length >= 3 && !PACKAGING_NOISE_WORDS.has(t))

    return {
      med,
      normName,
      compactName,
      normBrand,
      brandIsManufacturer,
      nameTokens: Array.from(new Set(nameTokens)),
      brandTokens: Array.from(new Set(brandTokens)),
      genericSalts,
      strengthNumbers: allNumbers,
      normForm,
      manufacturerTokens,
    }
  })

  catalogIndexCache.set(catalog, indexed)
  return indexed
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
}

function hasWordBoundaryPhrase(text: string, phrase: string): boolean {
  if (!phrase) return false
  return new RegExp(`(?:^|\\s)${escapeRegExp(phrase)}(?:$|\\s)`).test(text)
}

function bestTokenSimilarity(
  targetToken: string,
  ocrTokens: string[],
  ocrVariantsMap: Map<string, string[]>,
): { kind: "exact" | "fuzzy" | "none"; similarity: number; matchedWord: string } {
  let bestSim = 0
  let bestWord = ""
  for (const rawTok of ocrTokens) {
    if (rawTok.length < 3) continue
    const variants = ocrVariantsMap.get(rawTok) || [rawTok]
    for (const v of variants) {
      if (v === targetToken) {
        return { kind: "exact", similarity: 1, matchedWord: rawTok }
      }
      if (targetToken.length >= 4 && v.length >= 4) {
        const sim = stringSimilarity(targetToken, v)
        if (sim > bestSim) {
          bestSim = sim
          bestWord = rawTok
        }
      }
    }
  }
  // Longer chemical names tolerate 2-3 blister/glare character defects safely
  const threshold = targetToken.length >= 9 ? 0.72 : targetToken.length >= 6 ? 0.76 : 0.80
  if (bestSim >= threshold) {
    return { kind: "fuzzy", similarity: bestSim, matchedWord: bestWord }
  }
  return { kind: "none", similarity: bestSim, matchedWord: "" }
}

/**
 * Multi-signal packaging & label matching engine.
 * Combines full drug name phrases, brand tokens, generic salt/ingredient matching,
 * strength alignment, dosage form alignment, and manufacturer tie-breakers while
 * filtering out generic blister/bottle boilerplate text.
 */
export function matchMedicineFromOCR(
  rawText: string,
  options?: { catalog?: Medicine[]; fileNameHint?: string },
): MedicineMatchResult {
  const catalog = options?.catalog && options.catalog.length > 0 ? options.catalog : medicineDatabase
  if (!rawText || !rawText.trim()) {
    return { best: null, candidates: [], extractedTerms: [], ocrText: "" }
  }

  // Keep original lines intact BEFORE normalizing whitespace inside each line!
  const rawLines = rawText
    .split(/\r?\n/)
    .map((l) => normalizeText(l))
    .filter((l) => l.length >= 2)

  const fullNorm = normalizeText(rawText)
  const fullCompact = fullNorm.replace(/\s+/g, "")
  if (!fullNorm) {
    return { best: null, candidates: [], extractedTerms: [], ocrText: rawText.trim() }
  }

  const allRawWords = fullNorm.split(" ").filter(Boolean)
  const tokenPool = allRawWords.filter(
    (w) => w.length >= 3 && !PACKAGING_NOISE_WORDS.has(w) && !/^\d+$/.test(w),
  )

  // Recover blister-bubble seam splits (e.g. "para cetamol" -> "paracetamol", "amoxi cillin" -> "amoxicillin")
  for (let i = 0; i < allRawWords.length - 1; i++) {
    const a = allRawWords[i]
    const b = allRawWords[i + 1]
    if (/^[a-z]{3,}$/.test(a) && /^[a-z]{3,}$/.test(b)) {
      const glued = `${a}${b}`
      if (!PACKAGING_NOISE_WORDS.has(glued)) {
        tokenPool.push(glued)
      }
    }
  }

  // Expand known Indian brand names into their canonical active molecules
  for (const tok of [...tokenPool]) {
    const baseKey = tok.replace(/\d+$/, "")
    const aliases = INDIAN_BRAND_ALIASES[tok] || INDIAN_BRAND_ALIASES[baseKey]
    if (aliases) {
      for (const a of aliases) tokenPool.push(a)
    }
  }

  const meaningfulTokens = Array.from(new Set(tokenPool))

  const tokenVariantsMap = new Map<string, string[]>()
  const canonicalOcrWords = new Set<string>()
  for (const tok of meaningfulTokens) {
    const vars = generateOcrTokenVariants(tok)
    tokenVariantsMap.set(tok, vars)
    for (const v of vars) canonicalOcrWords.add(v)
  }

  // Repair hyphenated short combos like "pan-0" -> "pan d" when Pantoprazole/Domperidone/Alkem exists
  const hasPanWithD =
    /\bpan[\s-]*(?:d|0)\b/i.test(rawText) ||
    /\bpand\b/.test(fullNorm) ||
    (/\bpan\b/.test(fullNorm) && /\bdomperidone\b/.test(fullNorm))

  const { explicitUnits: ocrUnitStrengths, allNumbers: ocrAllStrengths } = extractStrengthNumbers(rawText)

  // Detect printed dosage form on label
  const detectedForms = new Set<string>()
  for (const [canonicalForm, aliases] of Object.entries(FORM_KEYWORDS)) {
    if (aliases.some((alias) => hasWordBoundaryPhrase(fullNorm, alias))) {
      detectedForms.add(canonicalForm)
    }
  }

  const indexed = getIndexedCatalog(catalog)
  // First pass: find all distinct chemical salts present in the OCR text so we can penalize partial-ingredient false positives
  const presentSaltsInOcr = new Set<string>()
  for (const item of indexed) {
    for (const salt of item.genericSalts) {
      if (salt.length < 4) continue
      const match = bestTokenSimilarity(salt, meaningfulTokens, tokenVariantsMap)
      if (match.kind === "exact" || match.similarity >= 0.88) {
        presentSaltsInOcr.add(salt)
      }
    }
  }

  const scored: ScoredMedicineMatch[] = []

  for (const item of indexed) {
    const { med } = item
    let score = 0
    let identityHits = 0
    const matchedTerms: string[] = []
    const reasons: string[] = []

    // 1. Exact Full Name Match (highest reliability: "dolo 650", "pan d", "crocin advance", "combiflam")
    const isShortName = item.normName.length <= 3
    const nameExactInText =
      (!isShortName && hasWordBoundaryPhrase(fullNorm, item.normName)) ||
      (item.compactName.length >= 5 && fullCompact.includes(item.compactName)) ||
      rawLines.some((line) => line === item.normName)

    if (item.normName === "pan" && hasPanWithD) {
      // Suppress plain "Pan" tablet when packaging explicitly says "Pan-D"
      score -= 40
    } else if (item.normName === "pan d" && hasPanWithD) {
      score += 170
      identityHits += 2
      matchedTerms.push(med.name)
      reasons.push("Exact Pan-D packaging identifier")
    } else if (nameExactInText) {
      // Handle short ambiguous name like "pan" carefully: require either Pan brand context or Pantoprazole
      if (isShortName) {
        const hasContext =
          canonicalOcrWords.has("pantoprazole") ||
          item.strengthNumbers.some((n) => ocrAllStrengths.includes(n))
        if (hasContext) {
          score += 120
          identityHits++
          matchedTerms.push(med.name)
          reasons.push(`Matched name "${med.name}"`)
        }
      } else {
        const isMultiWord = item.normName.includes(" ")
        score += isMultiWord ? 195 : 155
        identityHits += 2
        matchedTerms.push(med.name)
        reasons.push(`Exact name "${med.name}"`)
      }
    } else if (item.nameTokens.length > 0) {
      // Name token matching (handles multi-word names where one word got cropped or numeric suffix handled below)
      let nameTokenScore = 0
      for (const nt of item.nameTokens) {
        if (nt.length < 3) continue
        const res = bestTokenSimilarity(nt, meaningfulTokens, tokenVariantsMap)
        if (res.kind === "exact") {
          nameTokenScore += 105 / item.nameTokens.length
          identityHits++
          if (!matchedTerms.includes(med.name)) matchedTerms.push(med.name)
          reasons.push(`Name token "${res.matchedWord}"`)
        } else if (res.kind === "fuzzy") {
          nameTokenScore += (78 * res.similarity) / item.nameTokens.length
          identityHits++
          if (!matchedTerms.includes(med.name)) matchedTerms.push(`${med.name}~`)
          reasons.push(`Fuzzy name "${res.matchedWord}"`)
        }
      }
      score += nameTokenScore
    }

    // 2. Specific Drug Brand Token Match (if brand isn't just manufacturer like "Alkem"/"GSK",
    // and avoid double-counting a word already credited via nameTokens)
    if (!item.brandIsManufacturer && item.brandTokens.length > 0 && item.normBrand !== item.normName) {
      for (const bt of item.brandTokens) {
        if (bt === "pan" && hasPanWithD) continue
        if (item.nameTokens.includes(bt) && !nameExactInText && item.nameTokens.length > 1) {
          // If the drug name is "Crocin Advance" and OCR only saw "Crocin" without "Advance",
          // penalize the missing variant qualifier instead of boosting as an exact match
          score -= 15
          continue
        }
        const alreadyCreditedViaExactName = nameExactInText && item.nameTokens.includes(bt)
        const res = bestTokenSimilarity(bt, meaningfulTokens, tokenVariantsMap)
        if (res.kind === "exact") {
          score += alreadyCreditedViaExactName ? 25 : 95
          identityHits++
          matchedTerms.push(med.brand)
          reasons.push(`Brand "${med.brand}"`)
          break
        } else if (res.kind === "fuzzy") {
          score += (alreadyCreditedViaExactName ? 15 : 72) * res.similarity
          identityHits++
          matchedTerms.push(`${med.brand}~`)
          reasons.push(`Fuzzy brand "${res.matchedWord}"`)
          break
        }
      }
    }

    // 3. Generic Chemical Salt / Multi-Ingredient Matching
    if (item.genericSalts.length > 0) {
      let matchedSaltCount = 0
      let duplicateWithNameCount = 0
      let fuzzySaltBonus = 0
      const matchedSaltNames: string[] = []
      for (const salt of item.genericSalts) {
        const res = bestTokenSimilarity(salt, meaningfulTokens, tokenVariantsMap)
        if (res.kind === "exact") {
          matchedSaltCount++
          matchedSaltNames.push(salt)
          if (item.nameTokens.includes(salt)) duplicateWithNameCount++
        } else if (res.kind === "fuzzy") {
          matchedSaltCount++
          fuzzySaltBonus += res.similarity
          matchedSaltNames.push(`${salt}~`)
          if (item.nameTokens.includes(salt)) duplicateWithNameCount++
        }
      }

      if (matchedSaltCount > 0) {
        identityHits++
        const ratio = matchedSaltCount / item.genericSalts.length
        if (item.genericSalts.length >= 2) {
          if (ratio === 1) {
            // Exact multi-ingredient match (e.g., Pantoprazole + Domperidone -> Pan-D; Ibuprofen + Paracetamol -> Combiflam)
            const overlapDiscount = Math.min(80, duplicateWithNameCount * 40)
            score += 185 - overlapDiscount
            reasons.push(`All ${matchedSaltCount} active salts matched`)
          } else {
            // Partial combo match should NOT steal single-ingredient drugs unless brand also matched
            score += 24 * ratio - 32 * (item.genericSalts.length - matchedSaltCount)
            reasons.push(`Partial salt match (${matchedSaltCount}/${item.genericSalts.length})`)
          }
        } else {
          const singleSalt = item.genericSalts[0]
          // Do not double-count if med.name is literally the exact same chemical molecule ("Paracetamol" / "Ibuprofen")
          if (!item.nameTokens.includes(singleSalt)) {
            score += fuzzySaltBonus > 0 ? 74 : 92
            reasons.push(`Active ingredient "${matchedSaltNames[0]}"`)
          }
          // If packaging contains ANOTHER distinct active salt (e.g. packaging says "Ibuprofen + Paracetamol"),
          // penalize single-ingredient medicines relative to the combination product!
          const otherSalts = Array.from(presentSaltsInOcr).filter(
            (s) => s !== singleSalt && !item.nameTokens.includes(s),
          )
          if (otherSalts.length > 0) {
            score -= 48 * Math.min(2, otherSalts.length)
          }
        }
        for (const s of matchedSaltNames) {
          if (!matchedTerms.includes(s)) matchedTerms.push(s)
        }
      }
    }

    // Hard identity gate: reject purely incidental strength/form/manufacturer/noise overlaps
    if (identityHits === 0 || score < 55) continue

    // 4. Dosage Strength Alignment (+60 full align, +24 partial, -55 explicit conflict)
    if (item.strengthNumbers.length > 0 && ocrAllStrengths.length > 0) {
      const matchedNums = item.strengthNumbers.filter((n) => ocrAllStrengths.includes(n))
      if (matchedNums.length === item.strengthNumbers.length) {
        score += 60
        matchedTerms.push(med.strength)
        reasons.push(`Strength ${med.strength} confirmed`)
      } else if (matchedNums.length > 0) {
        score += 24
        matchedTerms.push(med.strength)
      } else if (ocrUnitStrengths.length > 0) {
        // Packaging explicitly printed a concrete dosage (e.g., "650mg") that disagrees with this med ("500mg")
        score -= 55
        reasons.push(`Strength mismatch (${med.strength})`)
      }
    }

    // 5. Dosage Form Alignment ("Tablet" vs "Syrup" vs "Capsule" vs "Cream")
    if (detectedForms.size > 0) {
      let formMatched = false
      for (const f of detectedForms) {
        if (item.normForm.includes(f)) {
          formMatched = true
          break
        }
      }
      if (formMatched) {
        score += 28
        matchedTerms.push(med.form)
        reasons.push(`Form: ${med.form}`)
      } else {
        score -= 22
      }
    }

    // 6. Manufacturer tie-breaker (+12 max ONLY after primary drug identity matched)
    if (item.manufacturerTokens.some((mt) => canonicalOcrWords.has(mt))) {
      score += 12
      reasons.push(`Mfr: ${med.manufacturer}`)
    }

    // Filename optional small tie-breaker
    if (options?.fileNameHint) {
      const normFile = normalizeText(options.fileNameHint)
      if (item.normName.length >= 4 && normFile.includes(item.normName)) score += 15
    }

    if (score >= 65) {
      const rawConf = Math.round(Math.min(99, Math.max(45, (score / 260) * 100)))
      scored.push({
        medicine: med,
        score: Math.round(score),
        confidence: rawConf,
        matchedTerms: Array.from(new Set(matchedTerms)),
        reasons,
      })
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score
    // Prefer exact-named brand/canonical record cleanly on tie
    return a.medicine.id.localeCompare(b.medicine.id)
  })

  // Calibrate top confidence using margin over #2 when close contenders exist
  const topCandidates = scored.slice(0, 6)
  if (topCandidates.length > 1) {
    const gap = topCandidates[0].score - topCandidates[1].score
    if (gap >= 60) {
      topCandidates[0] = {
        ...topCandidates[0],
        confidence: Math.max(topCandidates[0].confidence, 92),
      }
    } else if (gap < 15 && topCandidates[0].confidence > 86) {
      topCandidates[0] = { ...topCandidates[0], confidence: 82 }
    }
  }

  return {
    best: topCandidates[0] || null,
    candidates: topCandidates,
    extractedTerms: meaningfulTokens.slice(0, 12),
    ocrText: rawText.trim(),
  }
}

export function extractCandidatesFromCode(rawValue: string): string[] {
  const trimmed = rawValue.trim()
  if (!trimmed) return []
  const candidates: string[] = [trimmed]

  if (/^https?:\/\//i.test(trimmed)) {
    try {
      const url = new URL(trimmed)
      for (const key of ["q", "medicine", "name", "drug", "barcode", "code", "gtin"]) {
        const param = url.searchParams.get(key)
        if (param?.trim()) candidates.unshift(param.trim())
      }
      // GS1 Digital Link path e.g. /01/08901030001234
      const gs1Match = url.pathname.match(/\/01\/(\d{8,14})/)
      if (gs1Match?.[1]) {
        candidates.unshift(gs1Match[1])
        if (gs1Match[1].length === 14 && gs1Match[1].startsWith("0")) {
          candidates.unshift(gs1Match[1].slice(1))
        }
      }
    } catch {
      // ignore invalid URL
    }
  }

  if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
    try {
      const parsed = JSON.parse(trimmed) as Record<string, unknown>
      for (const key of ["barcode", "gtin", "code", "name", "medicine", "genericName"]) {
        const val = parsed[key]
        if (typeof val === "string" && val.trim()) candidates.unshift(val.trim())
      }
    } catch {
      // ignore malformed JSON
    }
  }

  const digits = trimmed.replace(/\D/g, "")
  if (digits.length >= 8) {
    candidates.push(digits)
    if (digits.length === 14 && digits.startsWith("0")) {
      candidates.push(digits.slice(1))
    }
  }

  return Array.from(new Set(candidates))
}

export async function resolveCodeToMedicine(
  rawValue: string,
  catalog?: Medicine[],
): Promise<{ medicine: Medicine | null; candidates: ScoredMedicineMatch[]; matchedVia: string }> {
  const candidates = extractCandidatesFromCode(rawValue)
  const pool = catalog && catalog.length > 0 ? catalog : medicineDatabase

  for (const candidate of candidates) {
    const byBarcode =
      pool.find((m) => m.barcode === candidate) || searchMedicineByBarcode(candidate)
    if (byBarcode) {
      return {
        medicine: byBarcode,
        candidates: [
          {
            medicine: byBarcode,
            score: 300,
            confidence: 99,
            matchedTerms: [candidate],
            reasons: [`Exact barcode ${candidate}`],
          },
        ],
        matchedVia: `barcode ${candidate}`,
      }
    }
  }

  for (const candidate of candidates) {
    const matchRes = matchMedicineFromOCR(candidate, { catalog: pool })
    if (matchRes.best) {
      return {
        medicine: matchRes.best.medicine,
        candidates: matchRes.candidates,
        matchedVia: matchRes.best.matchedTerms.join(", ") || candidate,
      }
    }
    const directSearch = searchMedicines(candidate)
    if (directSearch.length > 0 && candidate.length >= 3) {
      return {
        medicine: directSearch[0],
        candidates: directSearch.slice(0, 4).map((m, idx) => ({
          medicine: m,
          score: 120 - idx * 15,
          confidence: idx === 0 ? 85 : 70,
          matchedTerms: [candidate],
          reasons: [`Catalog match "${candidate}"`],
        })),
        matchedVia: `"${candidate}"`,
      }
    }
  }

  for (const candidate of candidates.slice(0, 2)) {
    const asyncMatches = await searchMedicinesAsync(candidate)
    if (asyncMatches.length > 0) {
      return {
        medicine: asyncMatches[0],
        candidates: asyncMatches.slice(0, 4).map((m, idx) => ({
          medicine: m,
          score: 110 - idx * 10,
          confidence: 80,
          matchedTerms: [candidate],
          reasons: [`OpenFDA lookup "${candidate}"`],
        })),
        matchedVia: `OpenFDA ("${candidate}")`,
      }
    }
  }

  return { medicine: null, candidates: [], matchedVia: "" }
}

// ---------- Browser Canvas Image Preprocessing & Multi-Pass Pipeline ----------

function cloneAndScaleCanvas(
  src: HTMLCanvasElement | HTMLImageElement | ImageBitmap,
  srcW: number,
  srcH: number,
  targetMinDim = 900,
  targetMaxDim = 1600,
): HTMLCanvasElement {
  const maxSide = Math.max(srcW, srcH)
  let scale = 1
  if (maxSide < targetMinDim) {
    scale = Math.min(2.5, targetMinDim / Math.max(1, maxSide))
  } else if (maxSide > targetMaxDim) {
    scale = targetMaxDim / maxSide
  }
  const w = Math.max(1, Math.round(srcW * scale))
  const h = Math.max(1, Math.round(srcH * scale))
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (ctx) {
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(src, 0, 0, w, h)
  }
  return canvas
}

/**
 * Assess frame brightness and Laplacian edge sharpness so blurry motion-smeared
 * camera frames do not trigger unreliable OCR guesses.
 */
export function assessFrameQuality(canvas: HTMLCanvasElement): FrameQuality {
  const ctx = canvas.getContext("2d", { willReadFrequently: true })
  if (!ctx) return { ok: false, brightness: 0, variance: 0, sharpness: 0, reason: "Canvas unavailable" }

  const w = canvas.width
  const h = canvas.height
  if (w < 40 || h < 40) {
    return { ok: false, brightness: 0, variance: 0, sharpness: 0, reason: "Frame too small" }
  }

  const data = ctx.getImageData(0, 0, w, h).data
  const step = 4
  let sum = 0
  let sumSq = 0
  let count = 0
  let edgeSum = 0
  let edgeCount = 0

  for (let y = 2; y < h - 2; y += step) {
    for (let x = 2; x < w - 2; x += step) {
      const idx = (y * w + x) * 4
      const lum = 0.299 * data[idx] + 0.587 * data[idx + 1] + 0.114 * data[idx + 2]
      sum += lum
      sumSq += lum * lum
      count++

      const rIdx = (y * w + (x + 2)) * 4
      const bIdx = ((y + 2) * w + x) * 4
      const lumR = 0.299 * data[rIdx] + 0.587 * data[rIdx + 1] + 0.114 * data[rIdx + 2]
      const lumB = 0.299 * data[bIdx] + 0.587 * data[bIdx + 1] + 0.114 * data[bIdx + 2]
      edgeSum += Math.abs(lum - lumR) + Math.abs(lum - lumB)
      edgeCount++
    }
  }

  const brightness = count > 0 ? sum / count : 0
  const variance = count > 0 ? Math.max(0, sumSq / count - brightness * brightness) : 0
  const sharpness = edgeCount > 0 ? edgeSum / edgeCount : 0

  if (brightness < 14) {
    return { ok: false, brightness, variance, sharpness, reason: "Frame too dark. Move to brighter light." }
  }
  if (brightness > 248 && variance < 100) {
    return { ok: false, brightness, variance, sharpness, reason: "Too much glare/overexposure on strip." }
  }
  if (variance < 50) {
    return { ok: false, brightness, variance, sharpness, reason: "No readable surface in frame. Center medicine label." }
  }
  // Balanced for real 480p-1080p laptop/mobile webcams while still catching blank/smeared frames
  if (sharpness < 1.35) {
    return { ok: false, brightness, variance, sharpness, reason: "Image too blurry. Hold steady and bring text into focus." }
  }

  return { ok: true, brightness, variance, sharpness }
}

/**
 * Center-crop & macro-upscale a video or photo canvas by `zoomFactor` (>= 1)
 * so small print on medicine strips fills the OCR/barcode viewport cleanly.
 */
export function cropAndZoomCanvas(src: HTMLCanvasElement, zoomFactor = 1): HTMLCanvasElement {
  const zoom = Math.max(1, Math.min(3, zoomFactor))
  if (zoom <= 1.01) return src
  const cw = Math.max(64, Math.round(src.width / zoom))
  const ch = Math.max(64, Math.round(src.height / zoom))
  const sx = Math.max(0, Math.round((src.width - cw) / 2))
  const sy = Math.max(0, Math.round((src.height - ch) / 2))
  const out = document.createElement("canvas")
  out.width = Math.max(src.width, 960)
  out.height = Math.round((ch / cw) * out.width)
  const ctx = out.getContext("2d")
  if (ctx) {
    ctx.imageSmoothingEnabled = true
    ctx.imageSmoothingQuality = "high"
    ctx.drawImage(src, sx, sy, cw, ch, 0, 0, out.width, out.height)
  }
  return out
}

function buildPreprocessedVariants(srcCanvas: HTMLCanvasElement): {
  enhanced: HTMLCanvasElement
  adaptiveBinary: HTMLCanvasElement
  inverted: HTMLCanvasElement
  centerCrop: HTMLCanvasElement
  isDarkBackground: boolean
} {
  const w = srcCanvas.width
  const h = srcCanvas.height
  const srcCtx = srcCanvas.getContext("2d", { willReadFrequently: true })!
  const imgData = srcCtx.getImageData(0, 0, w, h)
  const px = imgData.data
  const n = w * h
  const gray = new Uint8Array(n)
  const hist = new Uint32Array(256)
  let graySum = 0

  for (let i = 0; i < n; i++) {
    const o = i * 4
    const g = Math.round(0.299 * px[o] + 0.587 * px[o + 1] + 0.114 * px[o + 2])
    gray[i] = g
    graySum += g
    hist[g]++
  }
  const isDarkBackground = graySum / Math.max(1, n) < 110

  // Percentile contrast stretch (2%..98%) to neutralize dim lighting & glare
  let acc = 0
  let pLow = 0
  let pHigh = 255
  const lowCut = Math.floor(n * 0.02)
  const highCut = Math.ceil(n * 0.98)
  for (let v = 0; v < 256; v++) {
    acc += hist[v]
    if (acc <= lowCut) pLow = v
    if (acc <= highCut) pHigh = v
  }
  const span = Math.max(16, pHigh - pLow)

  const stretched = new Uint8Array(n)
  for (let i = 0; i < n; i++) {
    const val = Math.round(((gray[i] - pLow) * 255) / span)
    stretched[i] = val < 0 ? 0 : val > 255 ? 255 : val
  }

  // 1) Enhanced contrast + gentle 3x3 unsharp sharpen
  const enhanced = document.createElement("canvas")
  enhanced.width = w
  enhanced.height = h
  const enhCtx = enhanced.getContext("2d")!
  const enhOut = enhCtx.createImageData(w, h)
  const ed = enhOut.data

  for (let y = 0; y < h; y++) {
    const ym = y > 0 ? y - 1 : 0
    const yp = y < h - 1 ? y + 1 : h - 1
    for (let x = 0; x < w; x++) {
      const xm = x > 0 ? x - 1 : 0
      const xp = x < w - 1 ? x + 1 : w - 1
      const idx = y * w + x
      const center = stretched[idx]
      const neighbors =
        (stretched[ym * w + x] +
          stretched[yp * w + x] +
          stretched[y * w + xm] +
          stretched[y * w + xp]) *
        0.25
      const sharp = Math.max(0, Math.min(255, Math.round(center + 0.55 * (center - neighbors))))
      const o = idx * 4
      ed[o] = ed[o + 1] = ed[o + 2] = sharp
      ed[o + 3] = 255
    }
  }
  enhCtx.putImageData(enhOut, 0, 0)

  // 2) Fast integral-image adaptive binary threshold (defeats foil gradients & curved strip shadows)
  const integral = new Uint32Array((w + 1) * (h + 1))
  const iw = w + 1
  for (let y = 1; y <= h; y++) {
    let rowSum = 0
    for (let x = 1; x <= w; x++) {
      rowSum += stretched[(y - 1) * w + (x - 1)]
      integral[y * iw + x] = integral[(y - 1) * iw + x] + rowSum
    }
  }

  const adaptiveBinary = document.createElement("canvas")
  adaptiveBinary.width = w
  adaptiveBinary.height = h
  const binCtx = adaptiveBinary.getContext("2d")!
  const binOut = binCtx.createImageData(w, h)
  const bd = binOut.data
  const rad = Math.max(10, Math.round(Math.min(w, h) * 0.025))
  const offset = 9

  for (let y = 0; y < h; y++) {
    const y0 = Math.max(0, y - rad)
    const y1 = Math.min(h - 1, y + rad)
    for (let x = 0; x < w; x++) {
      const x0 = Math.max(0, x - rad)
      const x1 = Math.min(w - 1, x + rad)
      const area = (x1 - x0 + 1) * (y1 - y0 + 1)
      const sum =
        integral[(y1 + 1) * iw + (x1 + 1)] -
        integral[y0 * iw + (x1 + 1)] -
        integral[(y1 + 1) * iw + x0] +
        integral[y0 * iw + x0]
      const mean = sum / area
      const idx = y * w + x
      const v = stretched[idx] < mean - offset ? 0 : 255
      const o = idx * 4
      bd[o] = bd[o + 1] = bd[o + 2] = v
      bd[o + 3] = 255
    }
  }
  binCtx.putImageData(binOut, 0, 0)

  // 3) Inverted high-contrast (critical for white text on dark blue/teal/silver strips)
  const inverted = document.createElement("canvas")
  inverted.width = w
  inverted.height = h
  const invCtx = inverted.getContext("2d")!
  const invOut = invCtx.createImageData(w, h)
  const id = invOut.data
  for (let i = 0; i < n; i++) {
    const o = i * 4
    const v = 255 - ed[o]
    id[o] = id[o + 1] = id[o + 2] = v
    id[o + 3] = 255
  }
  invCtx.putImageData(invOut, 0, 0)

  // 4) Central ROI crop scaled cleanly for brand focus
  const cropW = Math.max(120, Math.round(w * 0.72))
  const cropH = Math.max(90, Math.round(h * 0.64))
  const cropX = Math.max(0, Math.round((w - cropW) / 2))
  const cropY = Math.max(0, Math.round((h - cropH) / 2))
  const cropCanvas = document.createElement("canvas")
  const outCropW = Math.max(cropW, 960)
  const outCropH = Math.round((cropH / cropW) * outCropW)
  cropCanvas.width = outCropW
  cropCanvas.height = outCropH
  const cc = cropCanvas.getContext("2d")!
  cc.imageSmoothingEnabled = true
  cc.imageSmoothingQuality = "high"
  cc.drawImage(enhanced, cropX, cropY, cropW, cropH, 0, 0, outCropW, outCropH)

  return { enhanced, adaptiveBinary, inverted, centerCrop: cropCanvas, isDarkBackground }
}

export function rotateCanvas(src: HTMLCanvasElement, deg: 90 | 180 | 270): HTMLCanvasElement {
  const out = document.createElement("canvas")
  const swap = deg === 90 || deg === 270
  out.width = swap ? src.height : src.width
  out.height = swap ? src.width : src.height
  const ctx = out.getContext("2d")
  if (ctx) {
    ctx.translate(out.width / 2, out.height / 2)
    ctx.rotate((deg * Math.PI) / 180)
    ctx.drawImage(src, -src.width / 2, -src.height / 2)
  }
  return out
}

export async function loadFileToCanvas(file: File | Blob): Promise<HTMLCanvasElement> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" })
      try {
        return cloneAndScaleCanvas(bitmap, bitmap.width, bitmap.height)
      } finally {
        bitmap.close?.()
      }
    } catch {
      // Fall back to HTMLImageElement
    }
  }

  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error("Could not decode image file"))
      el.src = url
    })
    return cloneAndScaleCanvas(img, img.naturalWidth || img.width, img.naturalHeight || img.height)
  } finally {
    URL.revokeObjectURL(url)
  }
}

export async function detectBarcodesOnCanvases(
  canvases: HTMLCanvasElement[],
  formats?: readonly string[],
): Promise<{ rawValue: string; format: string } | null> {
  if (typeof window === "undefined") return null
  const requestedStrings = formats && formats.length > 0 ? [...formats] : [...ALL_BARCODE_FORMATS]

  // 1) Try native browser BarcodeDetector first when present
  const Ctor = (window as unknown as { BarcodeDetector?: BarcodeDetectorCtorLike }).BarcodeDetector
  if (typeof Ctor === "function") {
    try {
      const supported = Ctor.getSupportedFormats ? await Ctor.getSupportedFormats() : [...ALL_BARCODE_FORMATS]
      const requested = requestedStrings.filter((f) => supported.includes(f))
      const detector = new Ctor(requested.length > 0 ? { formats: requested } : undefined)
      for (const c of canvases) {
        const detections = await detector.detect(c)
        const hit = detections.find((d) => typeof d.rawValue === "string" && d.rawValue.trim().length > 0)
        if (hit?.rawValue) {
          return { rawValue: hit.rawValue.trim(), format: hit.format || "barcode" }
        }
      }
    } catch {
      // Fall through cleanly to universal ZXing decoder
    }
  }

  // 2) Universal pure-JS @zxing/library fallback (works in Firefox, Safari, iOS, and low-contrast labels)
  try {
    const zxing = await import("@zxing/library")
    const formatMap: Record<string, number> = {
      ean_13: zxing.BarcodeFormat.EAN_13,
      ean_8: zxing.BarcodeFormat.EAN_8,
      upc_a: zxing.BarcodeFormat.UPC_A,
      upc_e: zxing.BarcodeFormat.UPC_E,
      code_128: zxing.BarcodeFormat.CODE_128,
      code_39: zxing.BarcodeFormat.CODE_39,
      itf: zxing.BarcodeFormat.ITF,
      codabar: zxing.BarcodeFormat.CODABAR,
      qr_code: zxing.BarcodeFormat.QR_CODE,
      data_matrix: zxing.BarcodeFormat.DATA_MATRIX,
    }
    const zxingFormats = requestedStrings
      .map((f) => formatMap[f])
      .filter((v): v is number => typeof v === "number")

    const reader = new zxing.MultiFormatReader()
    const hints = new Map<number, unknown>()
    hints.set(zxing.DecodeHintType.TRY_HARDER, true)
    if (zxingFormats.length > 0) {
      hints.set(zxing.DecodeHintType.POSSIBLE_FORMATS, zxingFormats)
    }
    reader.setHints(hints)

    // Normalize probe canvases to <= 840px so pure-JS ZXing runs in <80ms without stalling UI thread
    const normalizeProbe = (src: HTMLCanvasElement): HTMLCanvasElement => {
      const maxDim = Math.max(src.width, src.height)
      if (maxDim <= 840) return src
      const s = 840 / maxDim
      const dst = document.createElement("canvas")
      dst.width = Math.max(120, Math.round(src.width * s))
      dst.height = Math.max(120, Math.round(src.height * s))
      const ctx = dst.getContext("2d")
      if (ctx) {
        ctx.imageSmoothingEnabled = true
        ctx.imageSmoothingQuality = "high"
        ctx.drawImage(src, 0, 0, dst.width, dst.height)
      }
      return dst
    }

    for (let idx = 0; idx < canvases.length; idx++) {
      const probe = normalizeProbe(canvases[idx])
      const lumSrc = new zxing.HTMLCanvasElementLuminanceSource(probe)
      const invSrc = new zxing.InvertedLuminanceSource(lumSrc)
      const bitmaps = [
        new zxing.BinaryBitmap(new zxing.HybridBinarizer(lumSrc)),
        new zxing.BinaryBitmap(new zxing.HybridBinarizer(invSrc)),
        ...(idx === 0 ? [new zxing.BinaryBitmap(new zxing.GlobalHistogramBinarizer(lumSrc))] : []),
      ]
      for (const bmp of bitmaps) {
        try {
          const decoded = reader.decodeWithState(bmp)
          const raw = decoded.getText()?.trim()
          if (raw) {
            const fmtEnum = decoded.getBarcodeFormat()
            const fmtName =
              typeof fmtEnum === "number" && zxing.BarcodeFormat[fmtEnum]
                ? zxing.BarcodeFormat[fmtEnum].toLowerCase()
                : "barcode"
            reader.reset()
            return { rawValue: raw, format: fmtName }
          }
        } catch {
          // Try next binarizer / canvas
        }
      }
    }
    reader.reset()
  } catch {
    // ZXing unavailable or no code present
  }

  return null
}

let sharedOcrContextPromise: Promise<{
  worker: TesseractWorkerLike
  psmSparse: string
  psmAuto: string
}> | null = null
let ocrMutexTail: Promise<void> = Promise.resolve()

/**
 * Returns a single shared warm Tesseract.js worker across all scanners
 * so concurrent modals/uploads never collide on IndexedDB traineddata caches.
 */
export async function getSharedOcrWorker(): Promise<{
  worker: TesseractWorkerLike
  psmSparse: string
  psmAuto: string
}> {
  if (!sharedOcrContextPromise) {
    sharedOcrContextPromise = (async () => {
      const Tesseract = await import("tesseract.js")
      const worker = (await Tesseract.createWorker("eng")) as unknown as TesseractWorkerLike
      const psmSparse = Tesseract.PSM?.SPARSE_TEXT || "11"
      const psmAuto = Tesseract.PSM?.AUTO || "3"
      if (worker.setParameters) {
        await worker.setParameters({
          tessedit_pageseg_mode: psmSparse,
          preserve_interword_spaces: "1",
          user_defined_dpi: "300",
        })
      }
      return { worker, psmSparse, psmAuto }
    })().catch((err) => {
      sharedOcrContextPromise = null
      throw err
    })
  }
  return sharedOcrContextPromise
}

/**
 * Serializes access to the shared Tesseract WASM worker via a lightweight FIFO queue.
 */
export function runSerializedOcr<T>(
  task: (ctx: { worker: TesseractWorkerLike; psmSparse: string; psmAuto: string }) => Promise<T>,
): Promise<T> {
  const prev = ocrMutexTail
  let release!: () => void
  ocrMutexTail = new Promise<void>((resolve) => {
    release = resolve
  })
  return prev.then(async () => {
    try {
      const ctx = await getSharedOcrWorker()
      return await task(ctx)
    } finally {
      release()
    }
  })
}

async function recognizeCanvas(
  worker: TesseractWorkerLike,
  canvas: HTMLCanvasElement,
  psmMode?: string,
): Promise<{ text: string; confidence: number }> {
  try {
    if (worker.setParameters && psmMode) {
      await worker.setParameters({
        tessedit_pageseg_mode: psmMode,
        preserve_interword_spaces: "1",
        user_defined_dpi: "300",
      })
    }
    const { data } = await worker.recognize(canvas)
    return {
      text: data?.text?.trim() || "",
      confidence: typeof data?.confidence === "number" ? data.confidence : 0,
    }
  } catch {
    return { text: "", confidence: 0 }
  }
}

function combineOcrTexts(texts: string[]): string {
  const seenLines = new Set<string>()
  const merged: string[] = []
  for (const t of texts) {
    for (const line of t.split(/\r?\n/)) {
      const trimmed = line.trim()
      if (!trimmed) continue
      const key = normalizeText(trimmed)
      if (key && !seenLines.has(key)) {
        seenLines.add(key)
        merged.push(trimmed)
      }
    }
  }
  return merged.join("\n")
}

/**
 * Shared full multi-stage medicine scan from any canvas (still upload OR captured high-res camera frame):
 * 1. Dual Barcode / QR detection (Native + ZXing TRY_HARDER) on raw + enhanced + rotated canvases
 * 2. Contrast-stretched + unsharp mask OCR pass
 * 3. Adaptive binary (glare/foil resistant) + SPARSE_TEXT OCR pass
 * 4. Inverted white-on-dark foil pass & center ROI pass when needed
 * 5. 90° / 270° / 180° rotated label pass for vertically/inverted held strips
 * 6. Explicit barcode/OpenFDA/filename rescue when OCR returns sparse digits
 */
export async function scanMedicineFromCanvas(
  inputCanvas: HTMLCanvasElement,
  options?: {
    catalog?: Medicine[]
    fileNameHint?: string
    onProgress?: (pct: number, status: string) => void
  },
): Promise<ScanPipelineResult> {
  const progress = options?.onProgress
  const catalog = options?.catalog && options.catalog.length > 0 ? options.catalog : medicineDatabase
  const fileNameHint = options?.fileNameHint

  progress?.(14, "Normalizing resolution & preprocessing strip...")
  const baseCanvas = cloneAndScaleCanvas(inputCanvas, inputCanvas.width, inputCanvas.height)
  const variants = buildPreprocessedVariants(baseCanvas)

  // Step 1: Universal Barcode / QR detection (ZXing TRY_HARDER natively probes rotated orientations too)
  progress?.(22, "Checking barcode / QR code...")
  const codeHit = await detectBarcodesOnCanvases([
    baseCanvas,
    variants.enhanced,
  ])
  if (codeHit) {
    const resolved = await resolveCodeToMedicine(codeHit.rawValue, catalog)
    if (resolved.medicine) {
      progress?.(100, `Decoded ${codeHit.format}: ${resolved.medicine.name}`)
      return {
        best: resolved.candidates[0] || {
          medicine: resolved.medicine,
          score: 300,
          confidence: 99,
          matchedTerms: [codeHit.rawValue],
          reasons: [`Decoded ${codeHit.format}`],
        },
        candidates: resolved.candidates,
        ocrText: codeHit.rawValue,
        ocrConfidence: 99,
        detectedCode: codeHit.rawValue,
        detectedFormat: codeHit.format,
        matchedVia: resolved.matchedVia,
        passUsed: `barcode-${codeHit.format}`,
      }
    }
  }

  // Step 2: Serialized multi-pass OCR via shared warm Tesseract worker
  progress?.(32, "Preparing high-accuracy OCR engine...")

  const collectedTexts: string[] = []
  let bestConfidence = 0
  let bestPass = "enhanced"
  let currentMatch: MedicineMatchResult = { best: null, candidates: [], extractedTerms: [], ocrText: "" }

  await runSerializedOcr(async ({ worker, psmSparse, psmAuto }) => {
    // Pass 1: Prioritize inverted dark-foil contrast immediately when label background is dark
    const primaryPassCanvas = variants.isDarkBackground ? variants.inverted : variants.enhanced
    progress?.(45, variants.isDarkBackground ? "Scanning light-on-dark foil label..." : "Scanning label (contrast-enhanced pass)...")
    const p1 = await recognizeCanvas(worker, primaryPassCanvas, psmAuto)
    if (p1.text) {
      collectedTexts.push(p1.text)
      bestConfidence = Math.max(bestConfidence, p1.confidence)
      bestPass = variants.isDarkBackground ? "inverted-foil-primary" : "enhanced"
      currentMatch = matchMedicineFromOCR(p1.text, { catalog, fileNameHint })
    }

    // Pass 2: Adaptive Binary + Sparse Text (defeats foil glare & colored blister backgrounds)
    if (!currentMatch.best || currentMatch.best.confidence < 88) {
      progress?.(60, "Re-scanning with anti-glare strip filter...")
      const p2 = await recognizeCanvas(worker, variants.adaptiveBinary, psmSparse)
      if (p2.text) {
        collectedTexts.push(p2.text)
        bestConfidence = Math.max(bestConfidence, p2.confidence)
        const combined = combineOcrTexts(collectedTexts)
        const nextMatch = matchMedicineFromOCR(combined, { catalog, fileNameHint })
        if (!currentMatch.best || (nextMatch.best && nextMatch.best.score >= currentMatch.best.score)) {
          currentMatch = nextMatch
          bestPass = "adaptive-binary"
        }
      }
    }

    // Pass 3: Center ROI zoomed crop (eliminates background desk/finger clutter)
    if (!currentMatch.best || currentMatch.best.confidence < 84) {
      progress?.(72, "Zooming into center medicine packaging...")
      const p3 = await recognizeCanvas(worker, variants.centerCrop, psmSparse)
      if (p3.text) {
        collectedTexts.push(p3.text)
        bestConfidence = Math.max(bestConfidence, p3.confidence)
        const combined = combineOcrTexts(collectedTexts)
        const nextMatch = matchMedicineFromOCR(combined, { catalog, fileNameHint })
        if (!currentMatch.best || (nextMatch.best && nextMatch.best.score > currentMatch.best.score)) {
          currentMatch = nextMatch
          bestPass = "center-roi"
        }
      }
    }

    // Pass 4: Complementary contrast pass (inverted or standard)
    if (!currentMatch.best || currentMatch.best.confidence < 80) {
      const compCanvas = variants.isDarkBackground ? variants.enhanced : variants.inverted
      progress?.(82, "Scanning complementary foil contrast...")
      const p4 = await recognizeCanvas(worker, compCanvas, psmSparse)
      if (p4.text) {
        collectedTexts.push(p4.text)
        bestConfidence = Math.max(bestConfidence, p4.confidence)
        const combined = combineOcrTexts(collectedTexts)
        const nextMatch = matchMedicineFromOCR(combined, { catalog, fileNameHint })
        if (!currentMatch.best || (nextMatch.best && nextMatch.best.score > currentMatch.best.score)) {
          currentMatch = nextMatch
          bestPass = variants.isDarkBackground ? "enhanced-fallback" : "inverted-foil"
        }
      }
    }

    // Pass 5: 90°, 270°, and 180° rotated passes (vertically or upside-down held strips)
    if (!currentMatch.best || currentMatch.best.confidence < 75) {
      progress?.(90, "Checking rotated strip / bottle orientations...")
      const rotSource = variants.isDarkBackground ? variants.inverted : variants.enhanced
      for (const deg of [90, 270, 180] as const) {
        const rot = await recognizeCanvas(worker, rotateCanvas(rotSource, deg), psmSparse)
        if (rot.text) {
          collectedTexts.push(rot.text)
          bestConfidence = Math.max(bestConfidence, rot.confidence)
          const combined = combineOcrTexts(collectedTexts)
          const nextMatch = matchMedicineFromOCR(combined, { catalog, fileNameHint })
          if (!currentMatch.best || (nextMatch.best && nextMatch.best.score > currentMatch.best.score)) {
            currentMatch = nextMatch
            bestPass = `rotated-${deg}`
          }
          if (currentMatch.best && currentMatch.best.confidence >= 85) break
        }
      }
    }
  })

  const combinedOcr = combineOcrTexts(collectedTexts)

  // Embedded 8-14 digit barcodes inside OCR digits
  if (!currentMatch.best && combinedOcr) {
    const digitSeqs = combinedOcr.replace(/\s+/g, "").match(/\d{8,14}/g) || []
    for (const seq of digitSeqs) {
      const m = catalog.find((item) => item.barcode === seq) || searchMedicineByBarcode(seq)
      if (m) {
        progress?.(100, `Matched OCR barcode ${seq}: ${m.name}`)
        return {
          best: {
            medicine: m,
            score: 240,
            confidence: 95,
            matchedTerms: [seq, m.name],
            reasons: [`OCR barcode digits ${seq}`],
          },
          candidates: [
            {
              medicine: m,
              score: 240,
              confidence: 95,
              matchedTerms: [seq, m.name],
              reasons: [`OCR barcode digits ${seq}`],
            },
          ],
          ocrText: combinedOcr,
          ocrConfidence: bestConfidence,
          detectedCode: seq,
          detectedFormat: "ocr_digits",
          matchedVia: `barcode ${seq}`,
          passUsed: "ocr-barcode",
        }
      }
    }
  }

  // Last-resort OpenFDA check ONLY on strong alphabetical tokens extracted from OCR
  if (!currentMatch.best && currentMatch.extractedTerms.length > 0) {
    progress?.(95, "Checking remote pharmaceutical database...")
    for (const term of currentMatch.extractedTerms.filter((t) => t.length >= 5).slice(0, 3)) {
      const asyncHits = await searchMedicinesAsync(term)
      if (asyncHits.length > 0) {
        const synthesized: ScoredMedicineMatch[] = asyncHits.slice(0, 4).map((m, idx) => ({
          medicine: m,
          score: 100 - idx * 10,
          confidence: idx === 0 ? 78 : 65,
          matchedTerms: [term],
          reasons: [`OpenFDA match "${term}"`],
        }))
        progress?.(100, `Found via OpenFDA: ${synthesized[0].medicine.name}`)
        return {
          best: synthesized[0],
          candidates: synthesized,
          ocrText: combinedOcr,
          ocrConfidence: bestConfidence,
          detectedCode: null,
          detectedFormat: null,
          matchedVia: `OpenFDA ("${term}")`,
          passUsed: bestPass,
        }
      }
    }
  }

  // Honest explicit filename rescue ONLY when OCR yielded no drug match
  if (!currentMatch.best && fileNameHint) {
    const cleanFileName = fileNameHint.replace(/\.[^/.]+$/, "").replace(/[_-]+/g, " ")
    const fileMatch = matchMedicineFromOCR(cleanFileName, { catalog })
    if (fileMatch.best && fileMatch.best.confidence >= 70) {
      progress?.(100, `Matched from filename: ${fileMatch.best.medicine.name}`)
      return {
        best: {
          ...fileMatch.best,
          reasons: [...fileMatch.best.reasons, "Matched from filename hint"],
        },
        candidates: fileMatch.candidates,
        ocrText: combinedOcr,
        ocrConfidence: bestConfidence,
        detectedCode: null,
        detectedFormat: null,
        matchedVia: `filename "${cleanFileName}"`,
        passUsed: "filename-hint",
      }
    }
  }

  progress?.(100, currentMatch.best ? `Recognized ${currentMatch.best.medicine.name}` : "Scan complete")

  return {
    best: currentMatch.best,
    candidates: currentMatch.candidates,
    ocrText: combinedOcr,
    ocrConfidence: bestConfidence,
    detectedCode: null,
    detectedFormat: null,
    matchedVia: currentMatch.best ? currentMatch.best.matchedTerms.join(", ") : "",
    passUsed: bestPass,
  }
}

export async function scanMedicineFromFile(
  file: File,
  options?: {
    catalog?: Medicine[]
    onProgress?: (pct: number, status: string) => void
  },
): Promise<ScanPipelineResult> {
  options?.onProgress?.(8, "Decoding image & orientation...")
  const baseCanvas = await loadFileToCanvas(file)
  return scanMedicineFromCanvas(baseCanvas, {
    catalog: options?.catalog,
    fileNameHint: file.name,
    onProgress: options?.onProgress,
  })
}

/**
 * Fast live-camera frame OCR pipeline using an already-warm Tesseract worker.
 * Runs center ROI + adaptive binary + inverted foil + rotated 90°/270° fallback
 * so strips held vertically or angled in front of a camera decode accurately.
 */
export async function scanLiveFrameWithWorker(
  worker: TesseractWorkerLike,
  rawCanvas: HTMLCanvasElement,
  options?: { catalog?: Medicine[]; sparsePsm?: string },
): Promise<MedicineMatchResult> {
  const catalog = options?.catalog && options.catalog.length > 0 ? options.catalog : medicineDatabase
  const variants = buildPreprocessedVariants(rawCanvas)

  const psm = options?.sparsePsm || "11"
  const collectedTexts: string[] = []

  // Pass 1: Inverted first if dark foil, otherwise focused center ROI crop
  const firstCanvas = variants.isDarkBackground ? variants.inverted : variants.centerCrop
  const cropRes = await recognizeCanvas(worker, firstCanvas, psm)
  if (cropRes.text) collectedTexts.push(cropRes.text)

  let match = matchMedicineFromOCR(cropRes.text, { catalog })
  if (match.best && match.best.confidence >= 88) {
    return match
  }

  // Pass 2: Adaptive binary full frame (glare/foil gradient immunity)
  const binRes = await recognizeCanvas(worker, variants.adaptiveBinary, psm)
  if (binRes.text) collectedTexts.push(binRes.text)

  let combined = combineOcrTexts(collectedTexts)
  match = matchMedicineFromOCR(combined, { catalog })
  if (match.best && match.best.confidence >= 82) {
    return match
  }

  // Pass 3: Complementary foil pass
  const thirdCanvas = variants.isDarkBackground ? variants.centerCrop : variants.inverted
  const invRes = await recognizeCanvas(worker, thirdCanvas, psm)
  if (invRes.text) collectedTexts.push(invRes.text)

  combined = combineOcrTexts(collectedTexts)
  match = matchMedicineFromOCR(combined, { catalog })
  if (match.best && match.best.confidence >= 76) {
    return match
  }

  // Pass 4: 90° & 270° rotated strip passes for vertically-held strips/bottles
  for (const deg of [90, 270] as const) {
    const rotRes = await recognizeCanvas(worker, rotateCanvas(variants.centerCrop, deg), psm)
    if (rotRes.text) {
      collectedTexts.push(rotRes.text)
      combined = combineOcrTexts(collectedTexts)
      const next = matchMedicineFromOCR(combined, { catalog })
      if (!match.best || (next.best && next.best.score > match.best.score)) {
        match = next
      }
      if (match.best && match.best.confidence >= 80) break
    }
  }

  return match
}

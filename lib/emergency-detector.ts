/**
 * Emergency symptom detection for medical safety.
 * Detects emergency keywords in user input and returns
 * appropriate urgency level and response.
 */

export type EmergencyLevel = "none" | "warning" | "critical"

export interface EmergencyResult {
  level: EmergencyLevel
  keywords: string[]
  message: string
}

const CRITICAL_KEYWORDS = [
  "chest pain",
  "heart attack",
  "stroke",
  "can't breathe",
  "cannot breathe",
  "difficulty breathing",
  "breathing difficulty",
  "not breathing",
  "stopped breathing",
  "seizure",
  "seizures",
  "convulsions",
  "unconscious",
  "loss of consciousness",
  "passed out",
  "unresponsive",
  "severe bleeding",
  "heavy bleeding",
  "blood won't stop",
  "severe allergic reaction",
  "anaphylaxis",
  "throat swelling",
  "face swelling",
  "poisoning",
  "overdose",
  "suicidal",
  "suicide",
  "self harm",
  "paralysis",
  "sudden numbness",
  "sudden weakness",
  "slurred speech",
  "vision loss",
  "sudden blindness",
  "severe burn",
  "severe trauma",
  "gunshot",
  "stabbing",
  "drowning",
  "uncontrolled bleeding",
  "blue lips",
  "cyanosis",
  "unresponsive",
]

const WARNING_KEYWORDS = [
  "high fever",
  "severe headache",
  "worst headache",
  "severe pain",
  "vomiting blood",
  "coughing blood",
  "blood in stool",
  "fainting",
  "confusion",
  "disoriented",
  "severe abdominal pain",
  "pregnancy bleeding",
  "miscarriage",
  "broken bone",
  "fracture",
  "dehydration",
  "heatstroke",
  "heat stroke",
]

const NEGATION_CUES_REGEX =
  /(?:^|\b)(?:no|not|don't|do not|doesn't|does not|didn't|did not|haven't|have not|hasn't|without|denies|deny|denied|negative for|ruled out|neither|nor)\s+(?:[a-z0-9'/-]+\s+){0,6}$/

const PERSISTENCE_EXCEPTIONS_REGEX =
  /\b(?:relief\s+(?:from|of)|improvement\s+in|change\s+in|stop(?:ping)?)\s*$/

const TRAILING_NEGATION_REGEX =
  /^\s*(?::|-|\(|is|are|was)?\s*(?:absent|none|negative|no|ruled out)\b/

function isKeywordAffirmed(input: string, keyword: string): boolean {
  const sentences = input.split(/[.,;!?\n]+|\b(?:but|however|though|although|yet|except)\b/)
  let searchOffset = 0

  for (const clause of sentences) {
    let idx = clause.indexOf(keyword)
    while (idx !== -1) {
      const before = clause.slice(0, idx)
      const after = clause.slice(idx + keyword.length)

      // Check local tail since last "and" (unless negated earlier without breaking scope)
      const beforeAfterAnd = before.split(/\band\b/).pop() ?? before

      const hasPersistencePhrase = PERSISTENCE_EXCEPTIONS_REGEX.test(before)
      const precededByNegation =
        !hasPersistencePhrase &&
        (NEGATION_CUES_REGEX.test(beforeAfterAnd) || NEGATION_CUES_REGEX.test(before))
      const followedByNegation = TRAILING_NEGATION_REGEX.test(after)

      if (!precededByNegation && !followedByNegation) {
        return true
      }

      idx = clause.indexOf(keyword, idx + keyword.length)
    }
    searchOffset += clause.length
  }

  void searchOffset
  return false
}

export function detectEmergency(input: string): EmergencyResult {
  const normalized = input.toLowerCase().trim()
  const foundCritical: string[] = []
  const foundWarning: string[] = []

  for (const keyword of CRITICAL_KEYWORDS) {
    if (normalized.includes(keyword) && isKeywordAffirmed(normalized, keyword)) {
      foundCritical.push(keyword)
    }
  }

  // Compound meningitis / neuro red-flag: fever + stiff neck or altered mental state
  if (
    isKeywordAffirmed(normalized, "stiff neck") &&
    (isKeywordAffirmed(normalized, "fever") || isKeywordAffirmed(normalized, "high fever"))
  ) {
    foundCritical.push("fever with stiff neck")
  }

  for (const keyword of WARNING_KEYWORDS) {
    if (normalized.includes(keyword) && isKeywordAffirmed(normalized, keyword)) {
      foundWarning.push(keyword)
    }
  }

  if (foundCritical.length > 0) {
    return {
      level: "critical",
      keywords: foundCritical,
      message: `🚨 EMERGENCY DETECTED: This sounds like a medical emergency. Please call 102 (Ambulance) or 108 (Emergency Services) IMMEDIATELY. Do not wait for an AI response — seek professional medical help right now.`,
    }
  }

  if (foundWarning.length > 0) {
    return {
      level: "warning",
      keywords: foundWarning,
      message: `⚠️ Your symptoms may require urgent medical attention. Please consult a doctor as soon as possible. If symptoms worsen, call 102 or 108 immediately.`,
    }
  }

  return {
    level: "none",
    keywords: [],
    message: "",
  }
}

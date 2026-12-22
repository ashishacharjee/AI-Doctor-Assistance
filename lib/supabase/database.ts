"use client"

import { getClientSessionId, getSupabaseBrowserClient } from "@/lib/supabase/client"
import { medicineDatabase, type Medicine } from "@/lib/medicine-database"

export type AppointmentRecord = {
  when: string
  iso?: string
  mode: string
  patient: string
  phone?: string
}

export type SupabaseDoctorRow = {
  external_id: string
  name: string
  specialty: string
  qualification: string
  experience_label: string
  rating: number
  reviews_count: number
  location: string
  hospital_name: string
  consultation_fee: string
  availability: string
  languages: string[]
  image_url: string
  phone: string
  google_url: string
}

export type SupabaseHospitalRow = {
  slug: string
  name: string
  city: string
  image_url: string | null
  google_url: string
  rating?: number
  doctor_count?: number
}

function mapSupabaseMedicine(row: Record<string, unknown>): Medicine {
  return {
    id: String(row.slug || row.id || ""),
    name: String(row.name || ""),
    genericName: String(row.generic_name || ""),
    brand: String(row.brand || ""),
    strength: String(row.strength || ""),
    form: String(row.form || ""),
    price: Number(row.price || 0),
    manufacturer: String(row.manufacturer || ""),
    description: String(row.description || ""),
    uses: Array.isArray(row.uses) ? row.uses.map(String) : [],
    sideEffects: Array.isArray(row.side_effects) ? row.side_effects.map(String) : [],
    dosage: String(row.dosage || ""),
    precautions: Array.isArray(row.precautions) ? row.precautions.map(String) : [],
    category: String(row.category || ""),
    prescriptionRequired: Boolean(row.prescription_required),
    availability: (row.availability as Medicine["availability"]) || "In Stock",
    conditions: Array.isArray(row.conditions) ? row.conditions.map(String) : [],
    barcode: String(row.barcode || ""),
  }
}

export async function queryMedicinesFromSupabase(query: string, category?: string): Promise<Medicine[] | null> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return null
  try {
    let req = sb.from("medicines").select("*").limit(25)
    if (category && category !== "all") {
      req = req.eq("category", category)
    }
    const q = query.trim()
    if (q) {
      const safe = q.replace(/[%_,]/g, " ").trim()
      req = req.or(`name.ilike.%${safe}%,generic_name.ilike.%${safe}%,brand.ilike.%${safe}%`)
    }
    const { data, error } = await req
    if (error || !data || data.length === 0) return null
    return data.map((row) => mapSupabaseMedicine(row as Record<string, unknown>))
  } catch {
    return null
  }
}

export async function loadDoctorsFromSupabase(): Promise<SupabaseDoctorRow[] | null> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return null
  try {
    const { data, error } = await sb
      .from("doctors")
      .select("external_id,name,specialty,qualification,experience_label,rating,reviews_count,location,hospital_name,consultation_fee,availability,languages,image_url,phone,google_url")
      .order("rating", { ascending: false })
    if (error || !data || data.length === 0) return null
    return data as SupabaseDoctorRow[]
  } catch {
    return null
  }
}

export async function loadHospitalsFromSupabase(): Promise<SupabaseHospitalRow[] | null> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return null
  try {
    const { data, error } = await sb
      .from("hospital_directory_view")
      .select("slug,name,city,image_url,google_url,rating,doctor_count")
      .limit(8)
    if (error || !data || data.length === 0) return null
    return data as SupabaseHospitalRow[]
  } catch {
    return null
  }
}

export async function loadSessionAppointments(): Promise<Record<string, AppointmentRecord> | null> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return null
  try {
    const sessionId = getClientSessionId()
    const { data, error } = await sb
      .from("appointments")
      .select("doctor_external_id,slot_label,slot_iso,visit_mode,patient_name,patient_phone,status")
      .eq("client_session_id", sessionId)
      .in("status", ["scheduled", "rescheduled"])
    if (error || !data) return null
    const map: Record<string, AppointmentRecord> = {}
    for (const row of data) {
      map[String(row.doctor_external_id)] = {
        when: String(row.slot_label),
        iso: String(row.slot_iso),
        mode: String(row.visit_mode),
        patient: String(row.patient_name),
        phone: row.patient_phone ? String(row.patient_phone) : "",
      }
    }
    return map
  } catch {
    return null
  }
}

export async function upsertAppointmentInSupabase(payload: {
  doctorExternalId: string
  doctorName: string
  hospitalName: string
  record: AppointmentRecord
  isReschedule?: boolean
}): Promise<void> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return
  try {
    const sessionId = getClientSessionId()
    await sb.from("appointments").upsert(
      {
        client_session_id: sessionId,
        doctor_external_id: payload.doctorExternalId,
        doctor_name: payload.doctorName,
        hospital_name: payload.hospitalName,
        patient_name: payload.record.patient,
        patient_phone: payload.record.phone || "",
        visit_mode: payload.record.mode || "in-person",
        slot_iso: payload.record.iso || "",
        slot_label: payload.record.when,
        status: payload.isReschedule ? "rescheduled" : "scheduled",
      },
      { onConflict: "client_session_id,doctor_external_id" },
    )
  } catch {}
}

export async function cancelAppointmentInSupabase(doctorExternalId: string): Promise<void> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return
  try {
    const sessionId = getClientSessionId()
    await sb
      .from("appointments")
      .update({ status: "cancelled" })
      .eq("client_session_id", sessionId)
      .eq("doctor_external_id", doctorExternalId)
  } catch {}
}

export async function saveSymptomAssessmentToSupabase(payload: {
  symptoms: string[]
  duration?: string | null
  ageGroup?: string | null
  severity: string
  emergencyLevel: string
  conditions: unknown[]
  recommendations: string[]
  aiMode?: string
}): Promise<void> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return
  try {
    const sessionId = getClientSessionId()
    await sb.from("symptom_assessments").insert({
      client_session_id: sessionId,
      symptoms: payload.symptoms,
      duration: payload.duration || null,
      age_group: payload.ageGroup || null,
      overall_severity: payload.severity || "mild",
      emergency_level: payload.emergencyLevel || "none",
      conditions: payload.conditions,
      recommendations: payload.recommendations,
      ai_mode: payload.aiMode || "offline-clinical-ai",
    })
  } catch {}
}

export async function saveChatMessageToSupabase(payload: {
  sender: "user" | "assistant"
  content: string
  triageContext?: Record<string, unknown>
}): Promise<void> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return
  try {
    const sessionId = getClientSessionId()
    await sb.from("chat_messages").insert({
      client_session_id: sessionId,
      sender: payload.sender,
      content: payload.content,
      triage_context: payload.triageContext || null,
    })
  } catch {}
}

export async function loadRecentChatMessagesFromSupabase(): Promise<Array<{ sender: "user" | "assistant"; content: string }> | null> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return null
  try {
    const sessionId = getClientSessionId()
    const { data, error } = await sb
      .from("chat_messages")
      .select("sender,content")
      .eq("client_session_id", sessionId)
      .order("created_at", { ascending: true })
      .limit(30)
    if (error || !data || data.length === 0) return null
    return data as Array<{ sender: "user" | "assistant"; content: string }>
  } catch {
    return null
  }
}

export async function saveHealthRiskToSupabase(payload: {
  age: number
  bmi: number
  bp_systolic: number
  bp_diastolic: number
  cholesterol: number
  smoking: boolean
  diabetes: boolean
  family_history: string[]
  current_medications: string[]
  total_risk_score: number
  risk_level: string
  risk_factors: Record<string, unknown>
  drug_interactions: unknown[]
  recommendations: string[]
}): Promise<void> {
  const sb = getSupabaseBrowserClient()
  if (!sb) return
  try {
    const sessionId = getClientSessionId()
    await sb.from("health_risk_assessments").insert({
      client_session_id: sessionId,
      ...payload,
    })
  } catch {}
}

// Keep TypeScript type referenced cleanly
export type { Medicine }
export { medicineDatabase }

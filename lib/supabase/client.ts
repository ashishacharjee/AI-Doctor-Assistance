"use client"

import { createClient, type SupabaseClient } from "@supabase/supabase-js"

const SESSION_STORAGE_KEY = "ai-doc-session-v1"

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || ""
const SUPABASE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
  ""

export function isSupabaseConfigured(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_KEY)
}

export function getClientSessionId(): string {
  if (typeof window === "undefined") return "ssr-session-placeholder"
  try {
    const existing = window.localStorage.getItem(SESSION_STORAGE_KEY)
    if (existing && existing.length >= 8) return existing
    const fresh =
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? `aidoc-${crypto.randomUUID()}`
        : `aidoc-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`
    window.localStorage.setItem(SESSION_STORAGE_KEY, fresh)
    return fresh
  } catch {
    return "aidoc-local-session"
  }
}

let cachedClient: SupabaseClient | null = null
let cachedSessionId = ""

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  const sessionId = getClientSessionId()
  if (cachedClient && cachedSessionId === sessionId) return cachedClient
  cachedSessionId = sessionId
  cachedClient = createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      headers: {
        "x-client-session": sessionId,
      },
    },
  })
  return cachedClient
}

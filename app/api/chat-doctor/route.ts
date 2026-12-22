import { NextResponse } from "next/server"
import { generateOfflineDoctorChat, type ChatHistoryTurn } from "@/lib/clinical-ai-engine"

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>

    const rawMessage: unknown = body?.message
    const rawHistory: unknown = body?.history ?? body?.chatHistory ?? []

    if (typeof rawMessage !== "string" || rawMessage.trim().length === 0) {
      return NextResponse.json({ error: "Message is required" }, { status: 400 })
    }

    let message = rawMessage.trim()
    if (message.length > 2000) {
      return NextResponse.json({ error: "Message too long" }, { status: 400 })
    }
    message = message.replace(/<[^>]*>?/gm, "")

    const history = Array.isArray(rawHistory) ? (rawHistory as ChatHistoryTurn[]) : []
    const reply = generateOfflineDoctorChat(message, history)

    return NextResponse.json(reply, { status: 200 })
  } catch (err) {
    console.error("[chat-doctor] Error:", err)
    const fallback = generateOfflineDoctorChat("general health guidance")
    return NextResponse.json(fallback, { status: 200 })
  }
}

"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { GlassButton } from "@/components/liquid-glass"
import { GlassInput } from "@/components/liquid-glass/glass-input"
import { Send, Bot, User, Loader2, AlertTriangle, Heart, Stethoscope, MessageCircle, Mic, MicOff } from "lucide-react"
import { loadRecentChatMessagesFromSupabase, saveChatMessageToSupabase } from "@/lib/supabase/database"
import { playSoftAlert, playSuccessChime } from "@/lib/sound-effects"

interface SpeechRecognitionResultEventLike {
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionResultEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike

interface Message {
  id: string
  role: "user" | "assistant"
  content: string
  timestamp: Date
}

function parseInline(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g)
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return <strong key={index}>{part.slice(2, -2)}</strong>
    }
    if (part.startsWith("*") && part.endsWith("*")) {
      return <em key={index}>{part.slice(1, -1)}</em>
    }
    return <span key={index}>{part}</span>
  })
}

function renderMarkdown(text: string) {
  if (!text) return null
  const lines = text.split("\n")
  return lines.map((line, i) => {
    if (line.trim() === "") return <br key={i} />
    
    // Headers
    if (line.startsWith("### ")) {
      return <h3 key={i} className="text-lg font-bold mt-2 mb-1">{parseInline(line.slice(4))}</h3>
    }
    if (line.startsWith("## ")) {
      return <h2 key={i} className="text-xl font-bold mt-3 mb-2">{parseInline(line.slice(3))}</h2>
    }
    if (line.startsWith("# ")) {
      return <h1 key={i} className="text-2xl font-bold mt-4 mb-2">{parseInline(line.slice(2))}</h1>
    }

    // Lists
    if (line.match(/^[-*]\s+/)) {
      return <li key={i} className="ml-4 list-disc">{parseInline(line.replace(/^[-*]\s+/, ""))}</li>
    }
    if (line.match(/^\d+\.\s+/)) {
      return <li key={i} className="ml-4 list-decimal">{parseInline(line.replace(/^\d+\.\s+/, ""))}</li>
    }

    // Regular paragraph
    return <p key={i} className="mb-1">{parseInline(line)}</p>
  })
}

function getSuggestedQuestions(content: string) {
  const lower = content.toLowerCase()
  if (lower.includes("fever") || lower.includes("temperature")) return ["What foods should I eat during fever?", "How can I prevent this fever from spreading?", "Should I take antibiotics?"]
  if (lower.includes("headache") || lower.includes("migraine")) return ["Are there any specific exercises to reduce headache?", "Could this be related to my eyesight?", "What triggers should I avoid?"]
  if (lower.includes("heart") || lower.includes("chest")) return ["What are the warning signs of a heart attack?", "How can I improve my heart health?", "Should I take aspirin?"]
  if (lower.includes("stomach") || lower.includes("pain") || lower.includes("abdomen")) return ["What foods are safe for upset stomach?", "Could this be food poisoning?", "Is it okay to take antacids?"]
  if (lower.includes("cold") || lower.includes("cough")) return ["Is it safe to take steam inhalation?", "How long does a viral cough usually last?", "Which cough syrup is best for dry cough?"]
  if (lower.includes("blood pressure") || lower.includes("bp")) return ["How can I lower my blood pressure naturally?", "What is a normal BP reading?", "Is it okay to eat salt?"]
  if (lower.includes("sugar") || lower.includes("diabetes")) return ["What are good snacks for diabetics?", "How often should I check my blood sugar?", "What are the signs of low blood sugar?"]
  
  // Default suggestions
  return ["Can you explain more about this?", "What are the common side effects of these medicines?", "Are there any home remedies?"]
}

export function AIDocChat({ initialPrompt }: { initialPrompt?: string } = {}) {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content: `👋 Hello! I'm Dr. AI, your virtual medical assistant. I'm here to provide a listening ear and preliminary health guidance.

How can I help you feel better today? You can discuss:
🩺 **Symptoms** - Describe what you're experiencing
💊 **Medications** - Questions about common Indian medicines or side effects
🧠 **Mental Health** - Support for anxiety, stress, or sleep issues
👶 **Child Health** - Guidance for your little ones

*Please remember: I provide general guidance, not a final medical diagnosis. Always consult a real doctor for treatment.*`,
      timestamp: new Date(),
    },
  ])
  const [inputMessage, setInputMessage] = useState("")
  const [dynamicFollowUps, setDynamicFollowUps] = useState<string[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [speechSupported, setSpeechSupported] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null)

  useEffect(() => {
    if (initialPrompt && initialPrompt.trim()) {
      setInputMessage(initialPrompt.trim())
    }
  }, [initialPrompt])

  // Hydrate prior session messages from Supabase cleanly
  useEffect(() => {
    let active = true
    void loadRecentChatMessagesFromSupabase().then((rows) => {
      if (!active || !rows || rows.length === 0) return
      setMessages((prev) => [
        prev[0],
        ...rows.map((r, i) => ({
          id: `sb-${i}-${r.sender}`,
          role: r.sender,
          content: r.content,
          timestamp: new Date(),
        })),
      ])
    })
    return () => {
      active = false
    }
  }, [])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Initialize speech recognition
  useEffect(() => {
    if (typeof window !== "undefined" && ("webkitSpeechRecognition" in window || "SpeechRecognition" in window)) {
      const win = window as unknown as {
        SpeechRecognition?: SpeechRecognitionCtor
        webkitSpeechRecognition?: SpeechRecognitionCtor
      }
      const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition
      if (!SpeechRecognition) return
      setSpeechSupported(true)
      recognitionRef.current = new SpeechRecognition()
      recognitionRef.current.continuous = false
      recognitionRef.current.interimResults = false
      recognitionRef.current.lang = "en-US"

      recognitionRef.current.onresult = (event) => {
        const transcript = event.results[0][0].transcript
        setInputMessage(transcript)
        setIsListening(false)
      }

      recognitionRef.current.onerror = () => {
        setIsListening(false)
      }

      recognitionRef.current.onend = () => {
        setIsListening(false)
      }
    }
  }, [])

  const startListening = () => {
    if (recognitionRef.current) {
      setIsListening(true)
      recognitionRef.current.start()
    }
  }

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
      setIsListening(false)
    }
  }

  function sendMessageFactory() {
    return async function sendMessage(this: void) {
      if (!inputMessage.trim() || isLoading) return

      const userMessage: Message = {
        id: Date.now().toString(),
        role: "user",
        content: inputMessage.trim(),
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, userMessage])
      setInputMessage("")
      setIsLoading(true)
      void saveChatMessageToSupabase({ sender: "user", content: userMessage.content })

      try {
        const response = await fetch("/api/chat-doctor/", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: userMessage.content,
            chatHistory: messages
              .filter((m) => m.id !== "welcome")
              .slice(-6)
              .map((m) => ({
                role: m.role,
                content: m.content,
              })),
          }),
        })

        if (!response.ok) {
          throw new Error("Failed to get response")
        }

        const data = await response.json()
        const replyText =
          typeof data?.response === "string" ? data.response : "I had trouble generating a reply."
        if (Array.isArray(data?.followUps)) {
          setDynamicFollowUps(data.followUps.map(String))
        } else {
          setDynamicFollowUps([])
        }

        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          role: "assistant",
          content: replyText,
          timestamp: new Date(),
        }

        setMessages((prev) => [...prev, assistantMessage])
        playSuccessChime()
        void saveChatMessageToSupabase({ sender: "assistant", content: replyText })
      } catch (error) {
        console.error("Error:", error)
        playSoftAlert()
        const errorMessage: Message = {
          id: (Date.now() + 2).toString(),
          role: "assistant",
          content: `I’m having trouble connecting right now.

For immediate medical concerns:
🚑 Emergency: Call 102 (Ambulance) or 108 (Emergency Services)

You can also try:
- Using our symptom checker
- Finding doctors in your area
- Searching our medicine database`,
          timestamp: new Date(),
        }
        setMessages((prev) => [...prev, errorMessage])
      } finally {
        setIsLoading(false)
      }
    }
  }

  const sendMessage = sendMessageFactory()

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      sendMessage()
    }
  }

  const quickQuestions = [
    "I've had a high fever (102°F) and body ache for 2 days",
    "What should I do for severe chest pain and sweating?",
    "My blood sugar was 250 fasting this morning",
    "I have a throbbing headache on one side with nausea",
    "What are safe home remedies for my 3-year-old's cough?",
    "I'm feeling very anxious and having trouble sleeping",
  ]

  return (
    <div className="max-w-4xl mx-auto">
      {/* Emergency Alert */}
      <Alert className="mb-6 border-border bg-surface/80 backdrop-blur-md">
        <AlertTriangle className="h-4 w-4 text-rose-500" />
        <AlertDescription className="text-foreground">
          <strong>Medical Emergency?</strong> For life-threatening symptoms, call{" "}
          <a
            href="tel:102"
            className="press font-bold text-rose-600 underline underline-offset-4 dark:text-rose-400"
          >
            102 (Ambulance)
          </a>{" "}
          or{" "}
          <a
            href="tel:108"
            className="press font-bold text-rose-600 underline underline-offset-4 dark:text-rose-400"
          >
            108 (Emergency)
          </a>{" "}
          immediately.
        </AlertDescription>
      </Alert>

      <Card className="flex h-[min(560px,calc(100dvh-14rem))] min-h-[420px] flex-col bg-surface/90 border-border backdrop-blur-md">
        <CardHeader className="border-b border-border">
          <CardTitle className="flex items-center space-x-2 text-foreground">
            <div className="p-2 bg-muted rounded-full">
              <Stethoscope className="h-5 w-5 text-foreground" />
            </div>
            <span>AI Medical Assistant</span>
            <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 text-xs font-semibold text-white">
              <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-200" />
              Online
            </span>
          </CardTitle>
        </CardHeader>

        <CardContent className="min-h-0 flex-1 flex flex-col overflow-hidden p-0">
          {/* Messages */}
          <ScrollArea className="min-h-0 flex-1 p-4">
            <div className="space-y-4">
              {messages.map((message) => (
                <div
                  key={message.id}
                  className={`flex items-start space-x-3 ${
                    message.role === "user" ? "flex-row-reverse space-x-reverse" : ""
                  }`}
                >
                  <div className={`p-2 rounded-full ${message.role === "user" ? "bg-muted" : "bg-[#fbe1d1] dark:bg-[#5d2a1a]"}`}>
                    {message.role === "user" ? (
                      <User className="h-4 w-4 text-foreground" />
                    ) : (
                      <Bot className="h-4 w-4 text-[#5d2a1a] dark:text-[#fbe1d1]" />
                    )}
                  </div>
                  <div className={`flex-1 max-w-[80%] ${message.role === "user" ? "text-right" : ""}`}>
                    <div
                      className={`p-3 rounded-2xl ${
                        message.role === "user" ? "bg-foreground text-background ml-auto" : "bg-muted text-foreground"
                      }`}
                    >
                      <div className="text-sm space-y-1">
                        {message.role === "user" ? message.content : renderMarkdown(message.content)}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground mt-1" suppressHydrationWarning>
                      {message.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
              ))}

              {!isLoading && messages.length > 1 && messages[messages.length - 1].role === "assistant" && (
                <div className="flex flex-wrap gap-2 mt-4 ml-12 mb-2">
                  <span className="text-xs text-muted-foreground w-full mb-1">Suggested follow-ups:</span>
                  {(dynamicFollowUps.length > 0
                    ? dynamicFollowUps
                    : getSuggestedQuestions(messages[messages.length - 1].content)
                  ).map((q, i) => (
                    <button
                      key={i}
                      type="button"
                      className="press inline-flex cursor-pointer items-center rounded-full border border-border bg-surface/85 px-3.5 py-1.5 text-left text-xs font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted"
                      onClick={() => setInputMessage(q)}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              )}

              {isLoading && (
                <div className="flex items-start space-x-3">
                  <div className="p-2 rounded-full bg-[#fbe1d1] dark:bg-[#5d2a1a]">
                    <Bot className="h-4 w-4 text-[#5d2a1a] dark:text-[#fbe1d1]" />
                  </div>
                  <div className="flex-1">
                    <div className="p-3 rounded-2xl bg-muted inline-block">
                      <div className="flex items-center space-x-2">
                        <Loader2 className="h-4 w-4 animate-spin text-foreground" />
                        <span className="text-sm text-foreground font-medium animate-pulse">Dr. AI is analyzing your symptoms...</span>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
            <div ref={messagesEndRef} />
          </ScrollArea>

          {/* Quick Questions */}
          {messages.length === 1 && (
            <div className="p-4 border-t border-border bg-muted/40">
              <h4 className="text-sm font-medium text-foreground mb-2">Quick Questions:</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {quickQuestions.map((question, index) => (
                  <button
                    key={index}
                    type="button"
                    className="press flex cursor-pointer items-start gap-2.5 rounded-2xl border border-border bg-surface/85 px-3.5 py-2.5 text-left text-xs font-medium text-foreground shadow-xs backdrop-blur-sm transition-colors hover:bg-muted"
                    onClick={() => setInputMessage(question)}
                  >
                    <MessageCircle className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" />
                    <span>{question}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div className="border-t border-border p-4">
            <div className="flex items-center gap-2">
              <div className="min-w-0 flex-1">
                <GlassInput
                  size="lg"
                  value={inputMessage}
                  onValueChange={setInputMessage}
                  onKeyDown={handleKeyPress}
                  placeholder="Describe your symptoms or ask a health question..."
                  disabled={isLoading}
                  clearLabel="Clear chat message"
                />
              </div>
              {speechSupported && (
                <GlassButton
                  type="button"
                  size="lg"
                  onClick={isListening ? stopListening : startListening}
                  disabled={isLoading}
                  material={isListening ? "tinted" : "clear"}
                  className={`w-12 !px-0 ${isListening ? "bg-rose-600 text-white" : ""}`}
                  icon={isListening ? <MicOff /> : <Mic />}
                  aria-label={isListening ? "Stop voice dictation" : "Dictate message"}
                />
              )}
              <GlassButton
                type="button"
                size="lg"
                material="tinted"
                className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
                onClick={sendMessage}
                disabled={!inputMessage.trim() || isLoading}
                icon={isLoading ? <Loader2 className="animate-spin" /> : <Send />}
                iconPosition="start"
                aria-label="Send message"
              >
                Send
              </GlassButton>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Press Enter to send. This AI provides general health information only — consult healthcare professionals
              for medical advice.
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Medical Disclaimer */}
      <Alert className="mt-4 border-border bg-surface/80">
        <Heart className="h-4 w-4 text-foreground" />
        <AlertDescription className="text-muted-foreground">
          <strong className="text-foreground">Medical Disclaimer:</strong> This AI assistant provides general health information for educational
          purposes only. It does not replace professional medical advice, diagnosis, or treatment. Always consult
          qualified healthcare professionals for medical concerns.
        </AlertDescription>
      </Alert>
    </div>
  )
}

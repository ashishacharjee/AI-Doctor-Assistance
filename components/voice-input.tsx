"use client"

import { useState, useRef } from "react"
import { GlassButton } from "@/components/liquid-glass"
import { GlassSelect } from "@/components/liquid-glass/glass-select"
import { Mic, MicOff } from "lucide-react"

interface SpeechRecognitionEventLike {
  resultIndex: number
  results: ArrayLike<{ isFinal: boolean } & ArrayLike<{ transcript: string }>>
}

interface SpeechRecognitionErrorEventLike {
  error: string
}

interface SpeechRecognitionInstanceLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onstart: (() => void) | null
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstanceLike

interface VoiceInputProps {
  onTranscript: (text: string) => void
  isRecording: boolean
  onRecordingChange: (recording: boolean) => void
}

export function VoiceInput({ onTranscript, isRecording, onRecordingChange }: VoiceInputProps) {
  const [isSupported, setIsSupported] = useState(true)
  const [lang, setLang] = useState("en-IN")
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null)

  const startRecording = () => {
    if (!("webkitSpeechRecognition" in window) && !("SpeechRecognition" in window)) {
      setIsSupported(false)
      return
    }

    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor
      webkitSpeechRecognition?: SpeechRecognitionCtor
    }
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition
    if (!SpeechRecognition) {
      setIsSupported(false)
      return
    }
    const recognition = new SpeechRecognition()

    recognition.continuous = true
    recognition.interimResults = true
    recognition.lang = lang

    recognition.onstart = () => {
      onRecordingChange(true)
    }

    recognition.onresult = (event) => {
      let finalTranscript = ""

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript
        if (event.results[i].isFinal) {
          finalTranscript += transcript
        }
      }

      if (finalTranscript) {
        onTranscript(finalTranscript)
      }
    }

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error)
      onRecordingChange(false)
    }

    recognition.onend = () => {
      onRecordingChange(false)
    }

    recognitionRef.current = recognition
    recognition.start()
  }

  const stopRecording = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop()
    }
  }

  const toggleRecording = () => {
    if (isRecording) {
      stopRecording()
    } else {
      startRecording()
    }
  }

  if (!isSupported) {
    return (
      <div className="py-8 text-center">
        <p className="text-muted-foreground">Voice input is not supported in your browser</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col items-center gap-5 py-6 text-center">
      <div className="w-full max-w-xs text-left">
        <GlassSelect
          label="Speech Language"
          className="w-full"
          disabled={isRecording}
          value={lang}
          onValueChange={(next) => {
            if (next) setLang(next)
          }}
          options={[
            { value: "en-IN", label: "English (India)" },
            { value: "hi-IN", label: "Hindi (हिंदी)" },
            { value: "bn-IN", label: "Bengali (বাংলা)" },
          ]}
        />
      </div>
      <GlassButton
        type="button"
        onClick={toggleRecording}
        material="tinted"
        size="lg"
        icon={isRecording ? <MicOff className="animate-pulse" /> : <Mic />}
        iconPosition="start"
        className={
          isRecording
            ? "bg-rose-600 text-white"
            : "bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
        }
        aria-label={isRecording ? "Stop listening" : "Start voice recording"}
      >
        {isRecording ? "Stop Listening" : "Start Voice Input"}
      </GlassButton>
      <p className="text-sm font-medium text-muted-foreground">
        {isRecording ? "Listening... Speak clearly into your microphone" : "Tap to dictate your symptoms"}
      </p>
    </div>
  )
}

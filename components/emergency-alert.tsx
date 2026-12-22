"use client"

import { motion, AnimatePresence } from "framer-motion"
import { Phone, AlertTriangle, X } from "lucide-react"
import { GlassButton } from "@/components/liquid-glass"
import type { EmergencyResult } from "@/lib/emergency-detector"

interface EmergencyAlertProps {
  emergency: EmergencyResult
  onDismiss: () => void
}

export function EmergencyAlert({ emergency, onDismiss }: EmergencyAlertProps) {
  if (emergency.level === "none") return null

  const isCritical = emergency.level === "critical"

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: -10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: -10 }}
        className={`relative mb-4 rounded-2xl border p-5 shadow-lg backdrop-blur-md ${
          isCritical
            ? "border-rose-300 bg-rose-50/95 shadow-rose-200/40 dark:border-rose-500/40 dark:bg-rose-950/60 dark:shadow-rose-950/50"
            : "border-amber-300 bg-amber-50/95 shadow-amber-200/40 dark:border-amber-500/40 dark:bg-amber-950/50 dark:shadow-amber-950/40"
        }`}
        role="alert"
        aria-live="assertive"
      >
        <GlassButton
          size="sm"
          className="absolute right-2.5 top-2.5 w-8 !px-0"
          onClick={onDismiss}
          icon={<X />}
          aria-label="Dismiss alert"
        />

        <div className="flex items-start gap-3 pr-8">
          <div
            className={`rounded-xl p-2.5 ${
              isCritical ? "bg-rose-100 dark:bg-rose-500/20" : "bg-amber-100 dark:bg-amber-500/20"
            }`}
          >
            <AlertTriangle
              className={`h-6 w-6 ${
                isCritical
                  ? "animate-pulse text-rose-600 dark:text-rose-300"
                  : "text-amber-600 dark:text-amber-300"
              }`}
            />
          </div>
          <div className="min-w-0 flex-1">
            <h4
              className={`mb-1 text-base font-bold ${
                isCritical ? "text-rose-900 dark:text-rose-100" : "text-amber-900 dark:text-amber-100"
              }`}
            >
              {isCritical ? "Medical Emergency Detected" : "Urgent Medical Concern"}
            </h4>
            <p
              className={`mb-3 text-sm leading-relaxed ${
                isCritical ? "text-rose-800 dark:text-rose-200" : "text-amber-800 dark:text-amber-200"
              }`}
            >
              {emergency.message}
            </p>

            {isCritical && (
              <div className="flex flex-wrap gap-2">
                <GlassButton
                  asChild
                  size="sm"
                  material="tinted"
                  className="bg-rose-600 text-white"
                  icon={<Phone />}
                  iconPosition="start"
                >
                  <a href="tel:102">Call 102 (Ambulance)</a>
                </GlassButton>
                <GlassButton
                  asChild
                  size="sm"
                  icon={<Phone />}
                  iconPosition="start"
                >
                  <a href="tel:108">Call 108 (Emergency)</a>
                </GlassButton>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  )
}

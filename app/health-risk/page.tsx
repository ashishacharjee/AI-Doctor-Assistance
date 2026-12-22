"use client"

import React from "react"
import { HeartPulse } from "lucide-react"
import { Navbar } from "@/components/navbar"
import { SiteFooter } from "@/components/site-footer"
import { ArchitecturalGrid } from "@/components/architectural-grid"
import { HealthRiskCalculator } from "@/components/health-risk-calculator"

export default function HealthRiskPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar />

      <main className="mx-auto w-[calc(100%-1.5rem)] max-w-[1320px] flex-1 border-x border-rail pb-16 sm:w-[calc(100%-3rem)]">
        <div className="relative">
          <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
          <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />
          <section className="relative overflow-hidden border-b border-rail px-5 py-10 sm:px-10 sm:py-12">
            <ArchitecturalGrid cols={11} rows={5} className="opacity-70" />
            <div className="relative flex flex-col items-start gap-4">
              <div className="inline-flex items-center gap-2">
                <span className="inline-flex h-[22px] items-center gap-1.5 rounded-full bg-emerald-600 px-2.5 text-xs font-semibold text-white">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-emerald-200" />
                  Risk
                </span>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
                  <HeartPulse className="size-3.5 text-rose-500" />
                  Health Risk &amp; Interaction Analyzer
                </span>
              </div>
              <h1 className="font-serif text-3xl font-normal tracking-tight text-foreground sm:text-5xl">
                Personal Risk Calculator
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-muted-foreground">
                Evaluate cardiovascular and metabolic risk weights from your biometrics, family history, and current medications with live drug-pair screening.
              </p>
            </div>
          </section>

          <div className="px-4 py-8 sm:px-8 sm:py-10">
            <HealthRiskCalculator />
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}

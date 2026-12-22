"use client"

import Link from "next/link"
import { BrandLogo } from "@/components/brand-logo"
import { useSiteControls } from "@/components/providers"

export function SiteFooter() {
  const { openEmergency } = useSiteControls()

  return (
    <footer className="w-full border-t border-rail bg-background/80 backdrop-blur-sm">
      <div className="relative mx-auto grid w-[calc(100%-1.5rem)] max-w-[1320px] grid-cols-2 gap-8 border-x border-rail px-5 pt-12 pb-8 sm:w-[calc(100%-3rem)] sm:gap-10 sm:px-10 sm:pt-14 sm:pb-10 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
        <i aria-hidden="true" className="rivet" style={{ left: "-0.5px", top: "-0.5px", translate: "-50% -50%" }} />
        <i aria-hidden="true" className="rivet" style={{ right: "-0.5px", top: "-0.5px", translate: "50% -50%" }} />

        <div className="col-span-2 lg:col-span-1 space-y-3">
          <Link href="/" className="press inline-flex items-center gap-2 text-foreground">
            <span className="flex size-7 items-center justify-center rounded-full border border-teal-600/25 bg-teal-500/10 p-1 text-[#0d9488] dark:border-teal-400/30 dark:bg-teal-400/10 dark:text-[#2dd4bf]">
              <BrandLogo className="size-full" />
            </span>
            <span className="font-serif text-lg">AI Doctor Assistance</span>
          </Link>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Intelligent symptom analysis, medicine OCR lookup, specialist discovery, and health risk scoring.
          </p>
          <p className="text-xs text-faint">
            Informational guidance only. In medical emergencies call 102 or 108.
          </p>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="pb-1 text-xs font-semibold uppercase tracking-wider text-foreground">Care Tools</p>
          <Link href="/symptoms" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            AI Symptom Checker
          </Link>
          <Link href="/symptoms?tab=chat" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Dr. AI Consultation
          </Link>
          <Link href="/medicines" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Medicine Database & OCR
          </Link>
          <Link href="/doctors" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Doctors & Hospitals
          </Link>
          <Link href="/health-risk" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Health Risk Calculator
          </Link>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="pb-1 text-xs font-semibold uppercase tracking-wider text-foreground">Quick Access</p>
          <Link href="/medicines?tab=camera" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Live Camera Scanner
          </Link>
          <Link href="/medicines?tab=upload" className="text-sm text-muted-foreground transition-colors hover:text-foreground">
            Upload Prescription Photo
          </Link>
          <button
            type="button"
            onClick={openEmergency}
            className="cursor-pointer text-left text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Emergency Contacts (102/108)
          </button>
          <a
            href="tel:18005990019"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Kiran Helpline: 1800-599-0019
          </a>
        </div>

        <div className="flex flex-col gap-2.5">
          <p className="pb-1 text-xs font-semibold uppercase tracking-wider text-foreground">Developer</p>
          <a
            href="https://github.com/ashishacharjee"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            GitHub · @ashishacharjee
          </a>
          <a
            href="https://www.linkedin.com/in/ashish-chandra-acharjee/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            LinkedIn
          </a>
          <a
            href="mailto:ashish.acharjee@example.com"
            className="text-sm text-muted-foreground transition-colors hover:text-foreground"
          >
            Email
          </a>
        </div>
      </div>

      <div className="border-t border-rail">
        <div className="mx-auto flex w-[calc(100%-1.5rem)] max-w-[1320px] flex-wrap items-center justify-between gap-3 border-x border-rail px-5 py-4 text-xs text-faint sm:w-[calc(100%-3rem)] sm:px-10">
          <span>AI Doctor Assistance · Built by Ashish Chandra Acharjee</span>
          <span>React 19 · WebGL2 Liquid Glass · Supabase · Next.js 15</span>
        </div>
      </div>
    </footer>
  )
}

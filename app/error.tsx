"use client"

import { useEffect } from "react"
import Link from "next/link"
import { GlassButton } from "@/components/liquid-glass"
import "./error-tv.css"

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error(error)
  }, [error])

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col items-center justify-center p-4">
      <div className="main_wrapper scale-75 md:scale-100">
        <div className="main">
          <div className="antenna">
            <div className="antenna_shadow"></div>
            <div className="a1"></div>
            <div className="a1d"></div>
            <div className="a2"></div>
            <div className="a2d"></div>
            <div className="a_base"></div>
          </div>
          <div className="tv">
            <div className="cruve">
              <svg
                className="curve_svg"
                version="1.1"
                xmlns="http://www.w3.org/2000/svg"
                xmlnsXlink="http://www.w3.org/1999/xlink"
                viewBox="0 0 189.929 189.929"
                xmlSpace="preserve"
              >
                <path
                  d="M70.343,70.343c-30.554,30.553-44.806,72.7-39.102,115.635l-29.738,3.951C-5.442,137.659,11.917,86.34,49.129,49.13
              C86.34,11.918,137.664-5.445,189.928,1.502l-3.95,29.738C143.041,25.54,100.895,39.789,70.343,70.343z"
                ></path>
              </svg>
            </div>
            <div className="display_div">
              <div className="screen_out">
                <div className="screen_out1">
                  <div className="screen">
                    <span className="notfound_text"> ERROR</span>
                  </div>
                  <div className="screenM">
                    <span className="notfound_text"> ERROR</span>
                  </div>
                </div>
              </div>
            </div>
            <div className="lines">
              <div className="line1"></div>
              <div className="line2"></div>
              <div className="line3"></div>
            </div>
            <div className="buttons_div">
              <div className="b1"><div></div></div>
              <div className="b2"></div>
              <div className="speakers">
                <div className="g1">
                  <div className="g11"></div>
                  <div className="g12"></div>
                  <div className="g13"></div>
                </div>
                <div className="g"></div>
                <div className="g"></div>
              </div>
            </div>
          </div>
          <div className="bottom">
            <div className="base1"></div>
            <div className="base2"></div>
            <div className="base3"></div>
          </div>
        </div>
        <div className="text_404">
          <div className="text_4041">5</div>
          <div className="text_4042">0</div>
          <div className="text_4043">0</div>
        </div>
      </div>
      
      <div className="mt-8 text-center space-y-6">
        <h2 className="text-2xl font-serif text-foreground">Something went wrong</h2>
        <p className="text-muted-foreground max-w-md mx-auto">{error.message || "An unexpected error occurred."}</p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <GlassButton
            type="button"
            size="md"
            material="tinted"
            className="bg-neutral-900 text-white dark:bg-white dark:text-neutral-900"
            onClick={() => reset()}
          >
            Try Again
          </GlassButton>
          <GlassButton
            asChild
            pull={false}
            size="md"
            material="tinted"
            className="bg-muted text-foreground"
          >
            <Link href="/">Return Home</Link>
          </GlassButton>
        </div>
      </div>
    </div>
  )
}

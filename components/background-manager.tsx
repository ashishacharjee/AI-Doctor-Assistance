"use client"

import React from "react"
import { VantaCellsBg } from "@/components/ui/vanta-cells-bg"

/**
 * Dual-layer backdrop:
 *   1. Light/Dark Vanta.Cells WebGL canvas marked `data-glass-skip` for smooth 60fps interaction
 *   2. Pure DOM radial ambient glow blobs so WebGL2 Liquid Glass `dom-snapshot` refracts smooth accents
 */
export function BackgroundManager() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-20 overflow-hidden bg-background transition-colors duration-300"
    >
      <VantaCellsBg />
      <div
        className="absolute -top-40 left-[8%] h-[420px] w-[420px] rounded-full opacity-45 dark:opacity-25"
        style={{
          background: "radial-gradient(circle, rgba(251, 225, 209, 0.9) 0%, rgba(251, 225, 209, 0) 70%)",
        }}
      />
      <div
        className="absolute top-[22%] right-[6%] h-[480px] w-[480px] rounded-full opacity-35 dark:opacity-25"
        style={{
          background: "radial-gradient(circle, rgba(50, 145, 255, 0.28) 0%, rgba(50, 145, 255, 0) 72%)",
        }}
      />
      <div
        className="absolute -bottom-36 left-[28%] h-[460px] w-[460px] rounded-full opacity-35 dark:opacity-20"
        style={{
          background: "radial-gradient(circle, rgba(16, 185, 129, 0.22) 0%, rgba(16, 185, 129, 0) 72%)",
        }}
      />
    </div>
  )
}

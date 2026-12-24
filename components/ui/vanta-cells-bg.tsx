"use client"

import React, { useEffect, useRef } from "react"
import { useSiteControls } from "@/components/providers"

interface VantaEffect {
  destroy: () => void
  resize?: () => void
  renderer?: {
    domElement?: HTMLCanvasElement
    dispose?: () => void
    forceContextLoss?: () => void
    getContext?: () => WebGLRenderingContext | WebGL2RenderingContext | null
  }
  options?: Record<string, unknown>
  uniforms?: Record<
    string,
    {
      value?:
        | { set?: (x: number, y: number, z: number) => void }
        | number
    }
  >
}

type VantaCellsFactory = (opts: Record<string, unknown>) => VantaEffect

const LIGHT_VANTA_THEME = {
  color1: 0x0d9488, // Clinical teal cells
  color2: 0xdbeafe, // Soft clinical sky highlight
  backgroundColor: 0xf7f9fc,
  size: 1.45,
  speed: 1.15,
}

const DARK_VANTA_THEME = {
  color1: 0x052e2b, // Deep dark bio-teal obsidian
  color2: 0x14b8a6, // Bioluminescent emerald highlight
  backgroundColor: 0x06090d,
  size: 1.65,
  speed: 1.25,
}

function disposeVantaEffect(effect: VantaEffect | null) {
  if (!effect) return
  try {
    const gl = effect.renderer?.getContext?.()
    effect.renderer?.dispose?.()
    effect.renderer?.forceContextLoss?.()
    gl?.getExtension("WEBGL_lose_context")?.loseContext()
  } catch {}
  try {
    effect.destroy()
  } catch {}
}

export function VantaCellsBg() {
  const vantaRef = useRef<HTMLDivElement>(null)
  const effectRef = useRef<VantaEffect | null>(null)
  const { resolvedTheme } = useSiteControls()
  const themeRef = useRef(resolvedTheme)
  themeRef.current = resolvedTheme

  useEffect(() => {
    let active = true
    const el = vantaRef.current
    if (!el) return

    const init = async () => {
      try {
        const THREE = await import("three")
        if (!active || !vantaRef.current) return
        ;(window as unknown as { THREE?: typeof THREE }).THREE = THREE

        const vantaMod = (await import("vanta/dist/vanta.cells.min")) as {
          default?: VantaCellsFactory
        }
        const createCells = vantaMod.default
        if (!active || !vantaRef.current || typeof createCells !== "function") return

        if (effectRef.current) {
          disposeVantaEffect(effectRef.current)
          effectRef.current = null
        }

        const palette = themeRef.current === "dark" ? DARK_VANTA_THEME : LIGHT_VANTA_THEME
        effectRef.current = createCells({
          el: vantaRef.current,
          THREE,
          mouseControls: true,
          touchControls: true,
          gyroControls: false,
          minHeight: 200.0,
          minWidth: 200.0,
          scale: 1.0,
          scaleMobile: 1.0,
          ...palette,
        })
      } catch {
        // Fallback gracefully to radial CSS BackgroundManager when WebGL is disabled
      }
    }

    const onPageHide = () => {
      disposeVantaEffect(effectRef.current)
      effectRef.current = null
    }
    window.addEventListener("pagehide", onPageHide)

    const timer = window.setTimeout(() => {
      void init()
    }, 180)

    return () => {
      active = false
      window.removeEventListener("pagehide", onPageHide)
      window.clearTimeout(timer)
      disposeVantaEffect(effectRef.current)
      effectRef.current = null
    }
  }, [])

  // Update theme palette in-place on the live shader without tearing down or leaking WebGL contexts
  useEffect(() => {
    const eff = effectRef.current
    if (!eff) return
    const palette = resolvedTheme === "dark" ? DARK_VANTA_THEME : LIGHT_VANTA_THEME
    if (eff.options) {
      Object.assign(eff.options, palette)
    }
    const THREE = (window as unknown as { THREE?: { Color: new (hex: number) => { r: number; g: number; b: number } } }).THREE
    if (eff.uniforms && THREE) {
      for (const key of ["color1", "color2", "backgroundColor"] as const) {
        const u = eff.uniforms[key]?.value
        if (u && typeof u === "object" && typeof u.set === "function") {
          const c = new THREE.Color(palette[key])
          u.set(c.r, c.g, c.b)
        }
      }
      if (eff.uniforms.size) eff.uniforms.size.value = palette.size
      if (eff.uniforms.speed) eff.uniforms.speed.value = palette.speed
    }
  }, [resolvedTheme])

  return (
    <div
      id="vanta-cells-bg"
      ref={vantaRef}
      data-glass-skip=""
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 -z-10 transition-opacity duration-500 ${
        resolvedTheme === "dark" ? "opacity-55" : "opacity-35"
      }`}
    />
  )
}

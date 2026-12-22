"use client"

import React, { useRef, useEffect, useCallback } from 'react'

const COLORS = ['#8052ff', '#ffb829', '#15846e', '#e83e8c', '#0d6efd']
const PARTICLE_COUNT = 1000

// Shape generators: return [x, y] positions for each particle
function generateConstellation(i: number, total: number, w: number, h: number): [number, number] {
  // Random scatter across the canvas, clustered slightly toward center
  const angle = (i / total) * Math.PI * 2 + Math.random() * 0.5
  const r = Math.random() * Math.min(w, h) * 0.45
  return [w / 2 + Math.cos(angle) * r * (0.5 + Math.random()), h / 2 + Math.sin(angle) * r * (0.5 + Math.random())]
}

function generateLightbulb(i: number, total: number, w: number, h: number): [number, number] {
  const cx = w * 0.35, cy = h * 0.45
  const scale = Math.min(w, h) * 0.32
  const t = i / total

  if (t < 0.6) {
    // Bulb (circle at top)
    const angle = (t / 0.6) * Math.PI * 2
    const r = Math.sqrt(Math.random()) * scale * 0.9
    return [cx + Math.cos(angle) * r, cy - scale * 0.15 + Math.sin(angle) * r * 0.85]
  } else if (t < 0.8) {
    // Neck (narrow part below bulb)
    const tt = (t - 0.6) / 0.2
    const nw = scale * 0.2
    return [cx + (Math.random() - 0.5) * nw, cy + scale * 0.75 + tt * scale * 0.3]
  } else {
    // Base (screw lines)
    const tt = (t - 0.8) / 0.2
    const bw = scale * 0.25
    return [cx + (Math.random() - 0.5) * bw, cy + scale * 1.05 + tt * scale * 0.2]
  }
}

function generateBrain(i: number, total: number, w: number, h: number): [number, number] {
  const cx = w * 0.62, cy = h * 0.45
  const radius = Math.min(w, h) * 0.3
  const angle = Math.random() * Math.PI * 2
  const r = Math.sqrt(Math.random()) * radius
  let x = cx + Math.cos(angle) * r
  const y = cy + Math.sin(angle) * r * 0.75
  // Create sulcus (central gap)
  if (Math.abs(x - cx) < radius * 0.08) {
    x += (x > cx ? radius * 0.15 : -radius * 0.15)
  }
  return [x, y]
}

function generateStethoscope(i: number, total: number, w: number, h: number): [number, number] {
  const cx = w * 0.38, cy = h * 0.45
  const scale = Math.min(w, h) * 0.3
  const t = i / total

  if (t < 0.35) {
    // Chest piece (circle at bottom)
    const angle = (t / 0.35) * Math.PI * 2
    const r = Math.sqrt(Math.random()) * scale * 0.25
    return [cx, cy + scale * 0.7 + Math.sin(angle) * r, ]
      .map((v, idx) => idx === 0 ? cx + Math.cos(angle) * r : v) as [number, number]
  } else if (t < 0.7) {
    // Tube (U-shape going up)
    const tt = (t - 0.35) / 0.35
    const tubeY = cy + scale * 0.7 - tt * scale * 1.2
    const curve = Math.sin(tt * Math.PI) * scale * 0.4
    return [cx + curve + (Math.random() - 0.5) * 8, tubeY + (Math.random() - 0.5) * 8]
  } else {
    // Ear tips (two small circles at top)
    const tt = (t - 0.7) / 0.3
    const side = tt < 0.5 ? -1 : 1
    const angle = Math.random() * Math.PI * 2
    const r = Math.random() * scale * 0.12
    return [cx + side * scale * 0.3 + Math.cos(angle) * r, cy - scale * 0.5 + Math.sin(angle) * r]
  }
}

function generateGlobe(i: number, total: number, w: number, h: number): [number, number] {
  const cx = w * 0.58, cy = h * 0.5
  const radius = Math.min(w, h) * 0.38
  // Fibonacci sphere projection for even distribution
  const phi = Math.acos(1 - 2 * (i + 0.5) / total)
  const theta = Math.PI * (1 + Math.sqrt(5)) * i
  // 3D sphere -> 2D projection with rotation
  const x3d = Math.sin(phi) * Math.cos(theta)
  const y3d = Math.cos(phi)
  const z3d = Math.sin(phi) * Math.sin(theta)
  // Simple perspective projection
  const perspective = 1.5 / (1.5 + z3d * 0.5)
  return [cx + x3d * radius * perspective, cy + y3d * radius * perspective]
}

type ShapeName = 'constellation' | 'lightbulb' | 'brain' | 'stethoscope' | 'globe'

const SHAPE_GENERATORS: Record<ShapeName, (i: number, total: number, w: number, h: number) => [number, number]> = {
  constellation: generateConstellation,
  lightbulb: generateLightbulb,
  brain: generateBrain,
  stethoscope: generateStethoscope,
  globe: generateGlobe,
}

const SHAPE_ORDER: ShapeName[] = ['constellation', 'lightbulb', 'brain', 'stethoscope', 'globe']

interface MorphParticle {
  x: number
  y: number
  targets: Record<ShapeName, [number, number]>
  size: number
  color: string
  angle: number
  speed: number
  spin: number
  opacity: number
  isFilled: boolean
  isHero: boolean
}

function createParticle(i: number, total: number, w: number, h: number): MorphParticle {
  const isHero = i >= total - 18
  const targets: Record<string, [number, number]> = {}
  for (const name of SHAPE_ORDER) {
    targets[name] = SHAPE_GENERATORS[name](i, total, w, h)
  }
  return {
    x: targets.constellation[0],
    y: targets.constellation[1],
    targets: targets as Record<ShapeName, [number, number]>,
    size: isHero ? Math.random() * 25 + 15 : Math.random() * 3.5 + 1.5,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    angle: Math.random() * Math.PI * 2,
    speed: Math.random() * 0.5 + 0.1,
    spin: (Math.random() - 0.5) * (isHero ? 0.01 : 0.04),
    opacity: isHero ? Math.random() * 0.3 + 0.4 : 0.85,
    isFilled: !isHero && Math.random() > 0.7,
    isHero,
  }
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t
}

// Smooth easing for morphing
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
}

function drawTriangle(ctx: CanvasRenderingContext2D, p: MorphParticle) {
  ctx.save()
  ctx.translate(p.x, p.y)
  ctx.rotate(p.angle)

  // Bloom halo
  const haloSize = p.size + (p.isHero ? 3 : 2)
  ctx.beginPath()
  ctx.moveTo(0, -haloSize)
  ctx.lineTo(haloSize * 0.866, haloSize * 0.5)
  ctx.lineTo(-haloSize * 0.866, haloSize * 0.5)
  ctx.closePath()
  ctx.globalAlpha = p.opacity * 0.2
  ctx.strokeStyle = p.color
  ctx.fillStyle = p.color
  if (p.isFilled) ctx.fill()
  else ctx.stroke()

  // Core triangle
  ctx.beginPath()
  ctx.moveTo(0, -p.size)
  ctx.lineTo(p.size * 0.866, p.size * 0.5)
  ctx.lineTo(-p.size * 0.866, p.size * 0.5)
  ctx.closePath()
  ctx.globalAlpha = p.opacity
  ctx.lineWidth = p.isHero ? 1.5 : 1
  if (p.isFilled) ctx.fill()
  else ctx.stroke()

  ctx.restore()
}

export interface ParticleMorphProps {
  scrollProgress?: number // 0 to 1
}

export function ParticleBrain({ scrollProgress = 0 }: ParticleMorphProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const particlesRef = useRef<MorphParticle[]>([])
  const scrollRef = useRef(0)
  const dimsRef = useRef({ w: 0, h: 0 })

  // Update scroll ref without re-rendering
  scrollRef.current = scrollProgress

  const init = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const parent = canvas.parentElement
    const w = parent ? parent.clientWidth : window.innerWidth
    const h = parent ? parent.clientHeight : window.innerHeight
    canvas.width = w
    canvas.height = h
    dimsRef.current = { w, h }

    const particles: MorphParticle[] = []
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push(createParticle(i, PARTICLE_COUNT, w, h))
    }
    particlesRef.current = particles
  }, [])

  useEffect(() => {
    init()
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    let animId: number

    const animate = (time: number) => {
      const { w, h } = dimsRef.current
      ctx.clearRect(0, 0, w, h)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.15)'
      ctx.fillRect(0, 0, w, h)

      const t = time * 0.001
      const sp = scrollRef.current

      // Determine which two shapes to blend between
      const segmentCount = SHAPE_ORDER.length - 1 // 4 transitions
      const rawSegment = sp * segmentCount
      const segIdx = Math.min(Math.floor(rawSegment), segmentCount - 1)
      const segProgress = easeInOutCubic(Math.min(rawSegment - segIdx, 1))

      const fromShape = SHAPE_ORDER[segIdx]
      const toShape = SHAPE_ORDER[Math.min(segIdx + 1, SHAPE_ORDER.length - 1)]

      for (const p of particlesRef.current) {
        const from = p.targets[fromShape]
        const to = p.targets[toShape]

        // Interpolate target position
        const targetX = lerp(from[0], to[0], segProgress)
        const targetY = lerp(from[1], to[1], segProgress)

        // Smoothly move particle toward target with Brownian wiggle
        const motionRadius = p.isHero ? 20 : 8
        const destX = targetX + Math.cos(t * p.speed + p.angle) * motionRadius
        const destY = targetY + Math.sin(t * p.speed * 0.8 + p.angle) * motionRadius

        // Smooth chase (eased interpolation to prevent snapping)
        p.x = lerp(p.x, destX, 0.08)
        p.y = lerp(p.y, destY, 0.08)
        p.angle += p.spin

        drawTriangle(ctx, p)
      }

      animId = requestAnimationFrame(animate)
    }

    animId = requestAnimationFrame(animate)

    const handleResize = () => init()
    window.addEventListener('resize', handleResize)

    return () => {
      window.removeEventListener('resize', handleResize)
      cancelAnimationFrame(animId)
    }
  }, [init])

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full block"
      style={{ background: '#000' }}
    />
  )
}

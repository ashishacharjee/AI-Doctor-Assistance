import React from "react"

/**
 * Fine ruled architectural DOM grid centered behind clear glass stages,
 * copied from the Liquid Glass UI documentation demos so clear glass rims
 * visibly bend crisp lines and gradients.
 */
export function ArchitecturalGrid({
  cols = 13,
  rows = 7,
  className = "",
}: {
  cols?: number
  rows?: number
  className?: string
}) {
  const fade = (col: number, row: number) => {
    const distance = Math.hypot((col - (cols - 1) / 2) / (cols / 2), (row - (rows - 1) / 2) / (rows / 2))
    return Math.min(1, Math.max(0, (1 - distance) / 0.45))
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute top-1/2 left-1/2 -z-10 grid -translate-x-1/2 -translate-y-1/2 ${className}`}
      style={{ gridTemplateColumns: `repeat(${cols}, 40px)` }}
    >
      {Array.from({ length: cols * rows }, (_, i) => (
        <span
          key={i}
          className="relative size-10"
          style={{ opacity: fade(i % cols, Math.floor(i / cols)) }}
        >
          <span className="absolute inset-x-0 top-0 h-px bg-black/10 dark:bg-white/10" />
          <span className="absolute inset-y-0 left-0 w-px bg-black/10 dark:bg-white/10" />
        </span>
      ))}
    </div>
  )
}

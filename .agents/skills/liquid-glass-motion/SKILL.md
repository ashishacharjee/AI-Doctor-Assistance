---
name: liquid-glass-motion
description: >-
  Complete recipe for WebGL2 Liquid Glass UI components, smooth spring transitions,
  choreographed reveal animations, Web Audio tactile sound effects, regional greeting
  preloader, and Light/Dark Vanta.Cells backgrounds in Next.js App Router applications.
  Use when implementing or extending the Liquid Glass design system and animations.
---

# Liquid Glass & Motion Architecture

Reusable UI & animation pattern combining verbatim WebGL2 Liquid Glass (`engine.ts`, `dom-snapshot.ts`, `glass-sweep.ts`) with responsive viewport framing, Light/Dark Vanta.Cells backgrounds, tactile Web Audio SFX, and a fast regional greeting intro overlay.

## 1. Core Stack & Installation

Install the Liquid Glass registry and peer libraries cleanly:

```bash
npx shadcn@4.24.1 add https://liquidglass.onemorethink.dev/r/liquid-glass.json
npm install --save-exact @ui-sdk/core @ui-sdk/react three@0.134.0 vanta@0.5.24
```

Keep `components/liquid-glass/` verbatim from the registry so single-context WebGL2 refraction (`engine.ts`, `dom-snapshot.ts`) and spring physics remain intact.

## 2. Smoothness & Motion Principles

- **Default to `quick` tempo**: Call `setGlassTempo("quick")` in your root client provider (`components/providers.tsx`) so text morphs (`GlassSwap`) and state transitions land in ~250ms while preserving spring settle curves.
- **Avoid dragging `<Link>` targets (`pull={false}`)**: On `<GlassButton asChild>` wrapping navigation `<Link>` elements, pass `pull={false}` so pointer micro-movement on tap/click never translates the anchor box away from the user.
- **Fast Hero Entrance (`data-entered`)**:
  - Gate `[data-entered="1"]` strictly on `pathname === "/"` so navigating into another route first does not suppress Home `.enter` and `.wipe` keyframes.
  - Set `.enter` stagger delays cleanly (`0.02s`–`0.34s`) and finalize `data-entered="1"` at `~1.25s` after any intro preloader exits.
- **Viewport-Safe Framing**:
  - Frame the Hero inside `min-h-[calc(100dvh-var(--band,0px)-4rem)]` with compact vertical padding (`py-6 sm:py-10`) so primary CTAs stay above the fold across `320px` mobile, `768px` tablet, `1280x720` laptop, and `1440x900` desktop screens.
  - Avoid negative vertical margins larger than `my-3` on `GlassSlideToConfirm` wrappers.

## 3. UI & Layout Rules (`layout.md` & `badge.md`)

- **Glass only on controls, never on whole panels**: Use solid/translucent CSS surfaces (`bg-surface/85 backdrop-blur-md border-border`) for main cards, reserving `GlassCard` for focused refractive stages over animated gradients or marquee pills.
- **One `GlassBadge` rule**: Render at most one pill `GlassBadge` in the primary header (e.g., `Live`); keep auxiliary status pills as crisp semantic CSS badges.
- **Navigation links & CTA latency**: Avoid multi-second `sweep` waits on routine card/module links — reserve `sweepPage` with tight timing (`gather: 120, snap: 120, beat: 120, run: 780`) for primary focal gestures like Hero `GlassSlideToConfirm` and `toggleThemeWithSweep`.

## 4. Regional Intro Preloader (`components/ui/words-preloader.tsx`)

- Match the surrounding site aesthetic seamlessly: render a theme-native translucent surface (`bg-background/98 text-foreground` — avoiding full-viewport `backdrop-blur` over WebGL), matching `border-x border-rail` architectural page rails, `ArchitecturalGrid`, corner `.rivet` markers, `BrandLogo`, editorial `font-serif` display typography, hairline `scaleX` progress rail, and an understated frosted `Skip` button (`Escape` / click).
- Display culturally inclusive regional greetings (`Hello`, `नमस्ते`, `নমস্কার`, `வணக்கம்`, `నమస్కారం`, `ನಮಸ್ಕಾರ`, `നമസ്കാരം`, `سلام`, `Bonjour`) ending on `Welcome to AI Doctor Assistance` at `~1.88s` total duration (`exitAt = 1620ms` + `260ms` dissolve) tracked in `sessionStorage` (`ai-doc-intro-v1`).

## 5. Theme-Aware Vanta.Cells Backdrop (`components/ui/vanta-cells-bg.tsx`)

- Initialize `VANTA.CELLS` with bundled `three@0.134.0` + `vanta/dist/vanta.cells.min`:
  - Configure `mouseControls: true, touchControls: true, gyroControls: false, minHeight: 200.0, minWidth: 200.0, scale: 1.0`.
  - Pair distinct palettes per theme (`light`: clinical teal `0x0d9488` + soft sky `0xdbeafe` on `#f7f9fc` at `opacity-35`; `dark`: bio-obsidian `0x052e2b` + luminous emerald `0x14b8a6` on `#06090d` at `opacity-55`).
  - Mark the Vanta wrapper `data-glass-skip=""` and pair it with lightweight CSS radial blobs in `BackgroundManager` so WebGL2 `dom-snapshot` keeps 60fps clarity without cross-canvas readback overhead.

## 6. Tactile Web Audio Feedback (`lib/sound-effects.ts`)

- Synthesize crisp glass taps (`playGlassTap`), toggle clicks (`playSwitchClick`), completion chimes (`playSuccessChime`), and gentle alerts (`playSoftAlert`) directly via `AudioContext` — zero external MP3 requests.
- Wire a global passive `pointerdown` listener in `SiteStateBridge` with a Navbar mute toggle (`Volume2` / `VolumeX` via `.icon-swap`) persisted in `localStorage`.

## 7. Dark/Light Theme Synchronization

- Sync `document.documentElement.classList.contains("dark")` inside an inline `<head>` script before first paint.
- Inside `toggleThemeWithSweep`, check live `document.documentElement.classList.contains("dark")` before `resolvedTheme` so toggling theme right after a cold reload in dark mode never misfires.

## 8. Verification Checklist

1. Run `npx tsc --noEmit`, `npm run lint`, and `npm run build` with strict Next config checks enabled.
2. Verify in GPU-enabled headless Chromium (`--headless=new --enable-webgl`) across `320px`, `375px`, `768px`, `1280x720`, and `1440x900` viewports for zero horizontal overflow, clean Light/Dark contrast across popups (`GlassPopover`, `GlassSearch`, `GlassSelect`, `GlassMenu`, `GlassDropdownMenu`, `GlassDialog`), working navigation redirects, and zero console/page/500 errors.

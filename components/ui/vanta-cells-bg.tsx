'use client';

import React, { useEffect, useRef, useState } from 'react';

interface VantaEffect {
  destroy: () => void;
}

interface VantaNamespace {
  CELLS?: (opts: Record<string, unknown>) => VantaEffect;
}

export function VantaCellsBg() {
  const vantaRef = useRef<HTMLDivElement>(null);
  const [vantaEffect, setVantaEffect] = useState<VantaEffect | null>(null);

  useEffect(() => {
    if (!vantaEffect && vantaRef.current) {
      const vanta = (window as unknown as { VANTA?: VantaNamespace }).VANTA;
      if (typeof window !== 'undefined' && vanta?.CELLS) {
        setVantaEffect(
          vanta.CELLS({
            el: vantaRef.current,
            mouseControls: true,
            touchControls: true,
            gyroControls: false,
            minHeight: 200.00,
            minWidth: 200.00,
            scale: 1.00,
            color1: 0x17191c, // dark color matching Steep design
            color2: 0xfbe1d1, // blush peach
            size: 1.5,
            speed: 1.5
          })
        );
      }
    }
    return () => {
      if (vantaEffect) vantaEffect.destroy();
    };
  }, [vantaEffect]);

  return (
    <div 
      ref={vantaRef} 
      className="absolute inset-0 z-[-1] opacity-30" 
    />
  );
}

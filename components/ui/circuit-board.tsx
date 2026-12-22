"use client";

import React, { useEffect, useState, useRef } from "react";
import { motion } from "framer-motion";
import { cn } from "@/lib/utils";

export interface CircuitNode {
  id: string;
  x: number;
  y: number;
  label?: string;
  icon?: React.ReactNode;
  status?: "active" | "inactive" | "processing" | "error";
  size?: "sm" | "md" | "lg";
}

export interface CircuitConnection {
  from: string;
  to: string;
  animated?: boolean;
  bidirectional?: boolean;
  color?: string;
  pulseColor?: string;
}

export interface CircuitBoardProps extends React.HTMLAttributes<HTMLDivElement> {
  nodes: CircuitNode[];
  connections: CircuitConnection[];
  width?: number;
  height?: number;
  gridSize?: number;
  showGrid?: boolean;
  gridColor?: string;
  traceColor?: string;
  pulseColor?: string;
  nodeColor?: string;
  pulseSpeed?: number;
  traceWidth?: number;
  variant?: "light" | "dark";
}

export function CircuitBoard({
  nodes,
  connections,
  width = 600,
  height = 400,
  gridSize = 20,
  showGrid = true,
  gridColor,
  traceColor,
  pulseColor,
  nodeColor,
  pulseSpeed = 2,
  traceWidth = 2,
  variant,
  className,
  ...props
}: CircuitBoardProps) {
  const [isDark, setIsDark] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (variant === "dark") {
      setIsDark(true);
      return;
    }
    if (variant === "light") {
      setIsDark(false);
      return;
    }

    const checkDark = () =>
      setIsDark(
        document.documentElement.classList.contains("dark") ||
          document.documentElement.getAttribute("data-theme") === "dark",
      );
    checkDark();
    
    const observer = new MutationObserver(checkDark);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "data-theme"] });
    return () => observer.disconnect();
  }, [variant]);

  const defaultGrid = isDark ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
  const defaultTrace = isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)";
  const defaultPulse = isDark ? "#60a5fa" : "#3b82f6";
  const defaultNode = isDark ? "#1f2937" : "#ffffff";

  const getStatusColor = (status?: string) => {
    switch (status) {
      case "active": return isDark ? "#10b981" : "#059669";
      case "processing": return isDark ? "#3b82f6" : "#2563eb";
      case "error": return isDark ? "#ef4444" : "#dc2626";
      default: return isDark ? "#9ca3af" : "#6b7280";
    }
  };

  const getSize = (size?: string) => {
    switch (size) {
      case "sm": return 32;
      case "lg": return 64;
      default: return 48;
    }
  };

  const nodeMap = new Map(nodes.map(n => [n.id, n]));

  return (
    <div 
      ref={containerRef}
      className={cn("relative overflow-hidden", className)}
      style={{ width, height }}
      {...props}
    >
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {showGrid && (
          <pattern id="grid" width={gridSize} height={gridSize} patternUnits="userSpaceOnUse">
            <circle cx={gridSize / 2} cy={gridSize / 2} r={1} fill={gridColor || defaultGrid} />
          </pattern>
        )}
        {showGrid && <rect width="100%" height="100%" fill="url(#grid)" />}

        {connections.map((conn, i) => {
          const fromNode = nodeMap.get(conn.from);
          const toNode = nodeMap.get(conn.to);
          if (!fromNode || !toNode) return null;

          const dx = toNode.x - fromNode.x;
          const dy = toNode.y - fromNode.y;
          
          let path = "";
          if (Math.abs(dx) > Math.abs(dy)) {
            const midX = fromNode.x + dx / 2;
            path = `M ${fromNode.x} ${fromNode.y} L ${midX} ${fromNode.y} L ${midX} ${toNode.y} L ${toNode.x} ${toNode.y}`;
          } else {
            const midY = fromNode.y + dy / 2;
            path = `M ${fromNode.x} ${fromNode.y} L ${fromNode.x} ${midY} L ${toNode.x} ${midY} L ${toNode.x} ${toNode.y}`;
          }

          return (
            <g key={`conn-${i}`}>
              <path
                d={path}
                fill="none"
                stroke={conn.color || traceColor || defaultTrace}
                strokeWidth={traceWidth}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {conn.animated && (
                <>
                  <motion.circle
                    r={traceWidth * 1.5}
                    fill={conn.pulseColor || pulseColor || defaultPulse}
                    initial={{ offsetDistance: "0%" }}
                    animate={{ offsetDistance: "100%" }}
                    transition={{
                      duration: pulseSpeed,
                      repeat: Infinity,
                      ease: "linear"
                    }}
                    style={{ offsetPath: `path('${path}')` }}
                  />
                  {conn.bidirectional && (
                    <motion.circle
                      r={traceWidth * 1.5}
                      fill={conn.pulseColor || pulseColor || defaultPulse}
                      initial={{ offsetDistance: "100%" }}
                      animate={{ offsetDistance: "0%" }}
                      transition={{
                        duration: pulseSpeed,
                        repeat: Infinity,
                        ease: "linear"
                      }}
                      style={{ offsetPath: `path('${path}')` }}
                    />
                  )}
                </>
              )}
            </g>
          );
        })}
      </svg>

      {nodes.map(node => {
        const size = getSize(node.size);
        const color = getStatusColor(node.status);
        const isProcessing = node.status === 'processing';
        
        return (
          <motion.div
            key={node.id}
            className="absolute rounded-full flex flex-col items-center justify-center bg-white shadow-sm border border-[#ececec]"
            style={{
              width: size,
              height: size,
              left: node.x - size / 2,
              top: node.y - size / 2,
              backgroundColor: nodeColor || defaultNode,
              color,
            }}
            initial={false}
            animate={{
              boxShadow: isProcessing 
                ? [`0 0 0 0 ${color}40`, `0 0 0 ${size/4}px ${color}00`] 
                : "0 1px 3px rgba(0,0,0,0.1)",
            }}
            transition={{
              duration: 2,
              repeat: node.status === 'processing' ? Infinity : 0,
            }}
          >
            {node.icon && <span className="z-10">{node.icon}</span>}
            {node.label && (
              <span 
                className="absolute text-xs font-medium text-[#777b86]"
                style={{ top: size + 8, whiteSpace: "nowrap" }}
              >
                {node.label}
              </span>
            )}
            
            {/* Status indicator dot */}
            <div 
              className="absolute top-0 right-0 w-2 h-2 rounded-full"
              style={{ backgroundColor: color }}
            />
          </motion.div>
        );
      })}
    </div>
  );
}

export const CircuitPattern = {
  dataFlow: {
    nodes: [
      { id: '1', x: 50, y: 140, label: 'Input', status: 'active' as const },
      { id: '2', x: 200, y: 70, label: 'Process', status: 'processing' as const, size: 'lg' as const },
      { id: '3', x: 200, y: 210, label: 'Validate', status: 'processing' as const },
      { id: '4', x: 350, y: 140, label: 'Output', status: 'active' as const },
    ],
    connections: [
      { from: '1', to: '2', animated: true },
      { from: '1', to: '3', animated: true },
      { from: '2', to: '4', animated: true },
      { from: '3', to: '4', animated: true },
    ]
  },
  network: {
    nodes: [
      { id: 'c', x: 200, y: 140, size: 'lg' as const, status: 'processing' as const },
      { id: 'n1', x: 100, y: 70 },
      { id: 'n2', x: 300, y: 70 },
      { id: 'n3', x: 100, y: 210 },
      { id: 'n4', x: 300, y: 210 },
    ],
    connections: [
      { from: 'n1', to: 'c', animated: true, bidirectional: true },
      { from: 'n2', to: 'c', animated: true, bidirectional: true },
      { from: 'n3', to: 'c', animated: true, bidirectional: true },
      { from: 'n4', to: 'c', animated: true, bidirectional: true },
    ]
  },
  processor: {
    nodes: [
      { id: 'p', x: 200, y: 140, size: 'lg' as const, status: 'active' as const },
      { id: 'm1', x: 100, y: 140, status: 'processing' as const },
      { id: 'm2', x: 300, y: 140, status: 'processing' as const },
      { id: 'io1', x: 200, y: 40 },
      { id: 'io2', x: 200, y: 240 },
    ],
    connections: [
      { from: 'm1', to: 'p', animated: true },
      { from: 'p', to: 'm2', animated: true },
      { from: 'io1', to: 'p', animated: true, bidirectional: true },
      { from: 'p', to: 'io2', animated: true, bidirectional: true },
    ]
  },
  tree: {
    nodes: [
      { id: 'root', x: 200, y: 40, size: 'lg' as const, status: 'active' as const },
      { id: 'l1', x: 100, y: 120 },
      { id: 'r1', x: 300, y: 120 },
      { id: 'l2', x: 50, y: 200 },
      { id: 'l3', x: 150, y: 200 },
      { id: 'r2', x: 250, y: 200 },
      { id: 'r3', x: 350, y: 200 },
    ],
    connections: [
      { from: 'root', to: 'l1', animated: true },
      { from: 'root', to: 'r1', animated: true },
      { from: 'l1', to: 'l2', animated: true },
      { from: 'l1', to: 'l3', animated: true },
      { from: 'r1', to: 'r2', animated: true },
      { from: 'r1', to: 'r3', animated: true },
    ]
  }
};

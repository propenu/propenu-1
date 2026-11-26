"use client";

import { motion, useReducedMotion } from "framer-motion";

const NODES = [
  { cy: 32 },
  { cy: 108 },
  { cy: 184 },
  { cy: 260 },
];

export default function ConnectingGlowLine() {
  const reduceMotion = useReducedMotion();

  return (
    <svg
      aria-hidden
      className="pointer-events-none absolute -left-3 top-1 h-[292px] w-8"
      viewBox="0 0 32 292"
      fill="none"
    >
      <defs>
        <linearGradient id="promo-connect-stroke" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7CFF70" stopOpacity="0.15" />
          <stop offset="50%" stopColor="#7CFF70" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#7CFF70" stopOpacity="0.2" />
        </linearGradient>
        <filter id="promo-connect-glow" x="-80%" y="-20%" width="260%" height="140%">
          <feGaussianBlur stdDeviation="2.2" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>

      <path
        d="M16 12 C10 70, 24 120, 16 146 C8 172, 22 220, 16 280"
        stroke="url(#promo-connect-stroke)"
        strokeWidth="1.6"
        strokeDasharray="2.5 5.5"
        strokeLinecap="round"
        filter="url(#promo-connect-glow)"
        opacity="0.9"
      />

      {NODES.map((node, index) => (
        <motion.circle
          key={node.cy}
          cx="16"
          cy={node.cy}
          r="3.2"
          fill="#7CFF70"
          filter="url(#promo-connect-glow)"
          animate={
            reduceMotion
              ? undefined
              : {
                  opacity: [0.55, 1, 0.55],
                  scale: [0.92, 1.08, 0.92],
                }
          }
          transition={
            reduceMotion
              ? undefined
              : {
                  duration: 2.8,
                  delay: index * 0.35,
                  repeat: Infinity,
                  ease: "easeInOut",
                }
          }
        />
      ))}
    </svg>
  );
}

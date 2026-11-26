"use client";

import { motion, useReducedMotion } from "framer-motion";

export default function AnimatedGreenWave() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[150px] overflow-hidden sm:h-[170px]">
      <svg
        className="absolute inset-x-0 bottom-0 h-full w-[200%]"
        viewBox="0 0 1440 180"
        preserveAspectRatio="none"
        aria-hidden
      >
        <defs>
          <linearGradient id="promo-wave-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#004D35" stopOpacity="0.15" />
            <stop offset="45%" stopColor="#004D35" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#003528" stopOpacity="1" />
          </linearGradient>
          <linearGradient id="promo-wave-neon" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7CFF70" stopOpacity="0.15" />
            <stop offset="35%" stopColor="#7CFF70" stopOpacity="0.95" />
            <stop offset="70%" stopColor="#27AE60" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#7CFF70" stopOpacity="0.2" />
          </linearGradient>
          <filter id="promo-wave-glow" x="-10%" y="-80%" width="120%" height="260%">
            <feGaussianBlur stdDeviation="4.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <motion.g
          animate={reduceMotion ? undefined : { x: ["0%", "-50%"] }}
          transition={
            reduceMotion
              ? undefined
              : { duration: 11, ease: "linear", repeat: Infinity }
          }
        >
          <path
            d="M0,118 C180,78 320,150 480,112 C640,74 760,150 960,108 C1120,74 1280,140 1440,104 L1440,180 L0,180 Z"
            fill="url(#promo-wave-fill)"
          />
          <path
            d="M1440,118 C1620,78 1760,150 1920,112 C2080,74 2200,150 2400,108 C2560,74 2720,140 2880,104 L2880,180 L1440,180 Z"
            fill="url(#promo-wave-fill)"
          />

          <path
            d="M0,108 C170,70 310,142 470,104 C630,66 760,142 950,100 C1120,68 1280,132 1440,96"
            fill="none"
            stroke="url(#promo-wave-neon)"
            strokeWidth="3.5"
            strokeLinecap="round"
            filter="url(#promo-wave-glow)"
            opacity="0.95"
          />
          <path
            d="M1440,108 C1610,70 1750,142 1910,104 C2070,66 2200,142 2390,100 C2560,68 2720,132 2880,96"
            fill="none"
            stroke="url(#promo-wave-neon)"
            strokeWidth="3.5"
            strokeLinecap="round"
            filter="url(#promo-wave-glow)"
            opacity="0.95"
          />

          <path
            d="M0,122 C190,92 340,148 520,118 C700,88 820,150 1000,116 C1160,90 1300,138 1440,118"
            fill="none"
            stroke="#C7F5D9"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.35"
          />
          <path
            d="M1440,122 C1630,92 1780,148 1960,118 C2140,88 2260,150 2440,116 C2600,90 2740,138 2880,118"
            fill="none"
            stroke="#C7F5D9"
            strokeWidth="1.4"
            strokeLinecap="round"
            opacity="0.35"
          />
        </motion.g>
      </svg>
    </div>
  );
}

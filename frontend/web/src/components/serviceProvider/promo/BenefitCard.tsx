"use client";

import { motion, useReducedMotion } from "framer-motion";
import type { LucideIcon } from "lucide-react";

type BenefitCardProps = {
  icon: LucideIcon;
  title: string;
  delay?: number;
};

export default function BenefitCard({ icon: Icon, title, delay = 0 }: BenefitCardProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 12 }}
      animate={
        reduceMotion
          ? { opacity: 1, y: 0 }
          : {
              opacity: 1,
              y: [0, -4, 0],
            }
      }
      transition={
        reduceMotion
          ? { duration: 0 }
          : {
              opacity: { duration: 0.55, delay },
              y: {
                duration: 4.8,
                delay: delay + 0.4,
                repeat: Infinity,
                ease: "easeInOut",
              },
            }
      }
      className="relative flex h-[58px] w-full items-center gap-2.5 rounded-[18px] border border-[#7CFF70]/28 bg-[rgba(0,77,53,0.55)] px-3 shadow-[0_10px_28px_-14px_rgba(0,40,28,0.7),0_0_18px_rgba(124,255,112,0.12)] backdrop-blur-md sm:h-[65px] sm:w-[175px] sm:gap-3 sm:px-3.5"
    >
      <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#27AE60]/20 text-[#7CFF70] shadow-[0_0_14px_rgba(124,255,112,0.35)]">
        <Icon className="h-[18px] w-[18px]" strokeWidth={2.1} />
      </span>
      <p className="text-[12px] font-semibold leading-snug text-white sm:text-[13px]">{title}</p>
    </motion.div>
  );
}

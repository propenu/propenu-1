"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";

type ProviderHeroProps = {
  imageSrc: string;
  alt: string;
};

export default function ProviderHero({ imageSrc, alt }: ProviderHeroProps) {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, delay: 0.15, ease: "easeOut" }}
      className="relative h-full min-h-[280px] w-full sm:min-h-[340px] lg:min-h-[420px]"
    >
      <div
        className="absolute inset-0"
        style={{
          WebkitMaskImage:
            "radial-gradient(ellipse 78% 92% at 36% 62%, #000 38%, transparent 76%), linear-gradient(90deg, #000 0%, #000 52%, transparent 94%), linear-gradient(180deg, transparent 0%, #000 14%, #000 72%, transparent 100%)",
          maskImage:
            "radial-gradient(ellipse 78% 92% at 36% 62%, #000 38%, transparent 76%), linear-gradient(90deg, #000 0%, #000 52%, transparent 94%), linear-gradient(180deg, transparent 0%, #000 14%, #000 72%, transparent 100%)",
          WebkitMaskComposite: "source-in",
          maskComposite: "intersect",
        }}
      >
        <Image
          src={imageSrc}
          alt={alt}
          fill
          priority
          sizes="(min-width: 1024px) 42vw, 90vw"
          className="object-cover object-[42%_12%] drop-shadow-[0_28px_48px_rgba(0,40,28,0.5)]"
        />
      </div>

      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            "linear-gradient(90deg, rgba(0,77,53,0.02) 0%, rgba(0,107,66,0.06) 42%, rgba(0,77,53,0.55) 76%, rgba(0,77,53,0.92) 100%), linear-gradient(180deg, rgba(0,107,66,0.42) 0%, transparent 20%, transparent 66%, rgba(0,77,53,0.62) 100%), linear-gradient(0deg, rgba(0,53,40,0.35) 0%, transparent 28%)",
        }}
      />
    </motion.div>
  );
}

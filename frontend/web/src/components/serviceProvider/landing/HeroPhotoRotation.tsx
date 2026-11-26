"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styles from "./ServiceProviderLandingPage.module.css";

const scenes = [
  { image: "/service-provider-hero.png", position: "87% 27%", mirrored: true },
  { image: "/service-provider/interior-landing-designer.png", position: "30% 32%" },
  { image: "/service-provider/construction.jpg", position: "68% 47%" },
  { image: "/service-provider/home-care.jpg", position: "63% 19%" },
];

const HOLD_MS = 6500;

export default function HeroPhotoRotation() {
  const [slide, setSlide] = useState({ current: 0, previous: -1 });
  const loaded = useRef(new Set<number>());

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer: number | undefined;

    const updateRotation = () => {
      window.clearInterval(timer);
      if (reducedMotion.matches || document.hidden) return;
      timer = window.setInterval(() => {
        setSlide((visible) => {
          for (let offset = 1; offset < scenes.length; offset += 1) {
            const next = (visible.current + offset) % scenes.length;
            if (loaded.current.has(next)) return { current: next, previous: visible.current };
          }
          return visible;
        });
      }, HOLD_MS);
    };

    updateRotation();
    reducedMotion.addEventListener("change", updateRotation);
    document.addEventListener("visibilitychange", updateRotation);
    return () => {
      window.clearInterval(timer);
      reducedMotion.removeEventListener("change", updateRotation);
      document.removeEventListener("visibilitychange", updateRotation);
    };
  }, []);

  return (
    <div className={styles.heroPhoto} aria-hidden="true">
      {scenes.map(({ image, position, mirrored }, index) => (
        <div
          key={image}
          className={styles.heroScene}
          data-active={index === slide.current}
          data-previous={index === slide.previous}
        >
          <Image
            src={image}
            alt=""
            fill
            preload={index === 0}
            sizes="(min-width: 900px) 44vw, 80vw"
            className={mirrored ? `object-cover ${styles.mirroredPhoto}` : "object-cover"}
            style={{ objectPosition: position }}
            onLoad={() => { loaded.current.add(index); }}
          />
        </div>
      ))}
    </div>
  );
}

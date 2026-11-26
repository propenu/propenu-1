"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import {
  BarChart3,
  CalendarCheck2,
  ShieldCheck,
  Users,
} from "lucide-react";
import AnimatedGreenWave from "./AnimatedGreenWave";
import BenefitCard from "./BenefitCard";
import ConnectingGlowLine from "./ConnectingGlowLine";
import ProviderHero from "./ProviderHero";
import SlideIndicators from "./SlideIndicators";
import styles from "./ProviderPromoPanel.module.css";

const SLIDES = [
  {
    id: "home-care",
    image: "/service-provider/home-care.jpg",
    alt: "Home-service technician servicing an air conditioner while holding a tablet",
    title: (
      <>
        Become a
        <br />
        Propenu <span className="text-[#7CFF70]">Service Provider</span>
      </>
    ),
    subtitle:
      "Grow your business with verified property service requests from homeowners across India.",
    label: "Home care",
  },
  {
    id: "interior",
    image: "/service-provider/interior-landing-designer.png",
    alt: "Interior designer holding finish samples in a living room",
    title: (
      <>
        Become an
        <br />
        Interior <span className="text-[#7CFF70]">Design Partner</span>
      </>
    ),
    subtitle:
      "Showcase your studio, portfolio and service areas to homebuyers already planning their space.",
    label: "Interior",
  },
  {
    id: "construction",
    image: "/service-provider/construction.jpg",
    alt: "Construction professional reviewing plans at a home site",
    title: (
      <>
        Become a
        <br />
        Construction <span className="text-[#7CFF70]">Partner</span>
      </>
    ),
    subtitle:
      "Connect with homeowners ready to build, renovate or extend—with clear project requests.",
    label: "Construction",
  },
  {
    id: "home-loan",
    image: "/service-provider/home-loan.jpg",
    alt: "Home-loan advisor guiding a customer through a purchase",
    title: (
      <>
        Become a
        <br />
        Home Loan <span className="text-[#7CFF70]">Provider</span>
      </>
    ),
    subtitle:
      "Meet buyers when they’ve already found a home—and place your bank offer beside that moment.",
    label: "Home loan",
  },
] as const;

const BENEFITS = [
  { title: "Get Service Requests", icon: CalendarCheck2 },
  { title: "Grow Your Business", icon: BarChart3 },
  { title: "Build Trust & Credibility", icon: ShieldCheck },
  { title: "Reach More Customers", icon: Users },
] as const;

const INTERVAL_MS = 5200;

export default function ProviderPromoPanel({
  registrationLayout = false,
  initialSlide = "home-care",
}: {
  registrationLayout?: boolean;
  initialSlide?: (typeof SLIDES)[number]["id"];
}) {
  const [index, setIndex] = useState(() => SLIDES.findIndex((slide) => slide.id === initialSlide));
  const [paused, setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const slide = SLIDES[index];

  useEffect(() => {
    if (registrationLayout || paused || reduceMotion) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion, registrationLayout]);

  const indicators = (
    <SlideIndicators
      count={SLIDES.length}
      activeIndex={index}
      onChange={setIndex}
      labels={SLIDES.map((item) => item.label)}
    />
  );

  if (registrationLayout) {
    return (
      <aside className={styles.registration} aria-label="Propenu service provider introduction">
        <div className={styles.backdrop} aria-hidden="true" />
        <div className={styles.photoOutline}>
          <div className={styles.photo} data-service={slide.id}>
            <Image
              src={slide.image}
              alt={slide.alt}
              fill
              preload={slide.id === initialSlide}
              sizes="(min-width: 1024px) 37vw, 100vw"
            />
          </div>
        </div>
        <div className={styles.copy}>
          <h1>{slide.title}</h1>
          <p>{slide.subtitle}</p>
        </div>
        <ul className={styles.benefits}>
          {BENEFITS.map(({ icon: Icon, title }) => (
            <li key={title}>
              <Icon aria-hidden="true" />
              <span>{title}</span>
            </li>
          ))}
        </ul>
        <div className={styles.indicators}>{indicators}</div>
      </aside>
    );
  }

  return (
    <aside
      className="relative isolate flex h-full min-h-[640px] w-full flex-col overflow-hidden rounded-[28px] lg:min-h-[calc(100vh-2.5rem)]"
      style={{
        background:
          "radial-gradient(ellipse 95% 75% at 8% 0%, #008F52 0%, transparent 58%), radial-gradient(ellipse 65% 55% at 92% 12%, rgba(199,245,217,0.28) 0%, transparent 55%), radial-gradient(ellipse 70% 50% at 78% 92%, rgba(39,174,96,0.32) 0%, transparent 55%), linear-gradient(165deg, #006B42 0%, #005538 38%, #004D35 68%, #003528 100%)",
      }}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-label="Propenu service provider promo"
    >
      {/* Soft light curve on the right — matches reference organic shape */}
      <div
        aria-hidden
        className="pointer-events-none absolute -right-[22%] top-[-12%] h-[92%] w-[72%] rounded-[48%] bg-[radial-gradient(ellipse_at_35%_40%,rgba(199,245,217,0.34),rgba(124,255,112,0.08)_38%,transparent_68%)]"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-[8%] bottom-[22%] h-[48%] w-[48%] rounded-full bg-[radial-gradient(circle,rgba(124,255,112,0.14),transparent_70%)] blur-sm"
      />
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 opacity-40 ${
          reduceMotion ? "" : "provider-promo-glow"
        }`}
        style={{
          background:
            "radial-gradient(ellipse 50% 40% at 20% 30%, rgba(124,255,112,0.12), transparent 70%)",
        }}
      />

      <div className="relative z-10 flex flex-1 flex-col px-[10%] pb-4 pt-8 sm:pt-10">
        <motion.div
          key={`copy-${slide.id}`}
          initial={reduceMotion ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="max-w-[400px]"
        >
          <div className="mb-6 flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/12 text-[#7CFF70]">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
                <path
                  d="m4.5 11 7.5-6.5L19.5 11"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M6.5 10.5V19h11v-8.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
                <path
                  d="M10 19v-5h4v5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                />
              </svg>
            </span>
            <span className="text-[18px] font-bold tracking-tight text-white">Propenu</span>
          </div>

          <h1 className="text-[26px] font-bold leading-[1.15] tracking-tight text-white sm:text-[32px]">
            {slide.title}
          </h1>
          <p className="mt-3 max-w-[360px] text-[15px] leading-[1.5] text-white/75 sm:text-[17px]">
            {slide.subtitle}
          </p>
        </motion.div>

        <div className="relative mt-3 flex flex-1 items-end gap-1 sm:mt-4">
          <div className="relative min-h-[300px] flex-[1.2] sm:min-h-[360px] lg:min-h-[420px]">
            {SLIDES.map((item, slideIndex) => {
              const active = slideIndex === index;
              return (
                <div
                  key={item.id}
                  className={`absolute inset-0 transition-opacity duration-[900ms] ease-in-out ${
                    active ? "opacity-100" : "pointer-events-none opacity-0"
                  }`}
                  aria-hidden={!active}
                >
                  <ProviderHero imageSrc={item.image} alt={active ? item.alt : ""} />
                </div>
              );
            })}
          </div>

          <div className="relative z-20 mb-[16%] -ml-2 hidden w-[175px] shrink-0 sm:mb-[12%] sm:block lg:-ml-4 lg:mr-2">
            <ConnectingGlowLine />
            <div className="relative space-y-3 pl-5">
              {BENEFITS.map((benefit, benefitIndex) => (
                <BenefitCard
                  key={benefit.title}
                  icon={benefit.icon}
                  title={benefit.title}
                  delay={0.18 + benefitIndex * 0.08}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="relative z-20 mt-4 grid grid-cols-2 gap-2 sm:hidden">
          {BENEFITS.map((benefit, benefitIndex) => (
            <BenefitCard
              key={`m-${benefit.title}`}
              icon={benefit.icon}
              title={benefit.title}
              delay={0.1 + benefitIndex * 0.05}
            />
          ))}
        </div>
      </div>

      <AnimatedGreenWave />

      <div className="relative z-20 pb-5 pt-1">
        {indicators}
      </div>
    </aside>
  );
}

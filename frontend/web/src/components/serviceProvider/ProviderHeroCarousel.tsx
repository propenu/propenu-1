"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type Feature = {
  label: string;
  icon: "calendar" | "chart" | "shield" | "users" | "palette" | "home" | "hammer" | "bank";
};

type Slide = {
  id: string;
  image: string;
  alt: string;
  eyebrow: string;
  titleLead: string;
  titleAccent: string;
  subtitle: string;
  features: Feature[];
};

const SLIDES: Slide[] = [
  {
    id: "home-care",
    image: "/service-provider/home-care.jpg",
    alt: "Home-care professional servicing an air conditioner",
    eyebrow: "Become a",
    titleLead: "Propenu",
    titleAccent: "Service Provider",
    subtitle:
      "Grow your business with verified property service requests from homeowners across India.",
    features: [
      { label: "Get Service Requests", icon: "calendar" },
      { label: "Grow Your Business", icon: "chart" },
      { label: "Build Trust & Credibility", icon: "shield" },
      { label: "Reach More Customers", icon: "users" },
    ],
  },
  {
    id: "interior",
    image: "/service-provider/interior.jpg",
    alt: "Interior designer reviewing a styled living room",
    eyebrow: "Become an",
    titleLead: "Interior",
    titleAccent: "Design Partner",
    subtitle:
      "Showcase your studio, portfolio and service areas to homebuyers already planning their space.",
    features: [
      { label: "Show Your Portfolio", icon: "palette" },
      { label: "Win Design Leads", icon: "calendar" },
      { label: "Verified Studio Profile", icon: "shield" },
      { label: "Serve More Cities", icon: "users" },
    ],
  },
  {
    id: "construction",
    image: "/service-provider/construction.jpg",
    alt: "Construction professional reviewing plans at a home site",
    eyebrow: "Become a",
    titleLead: "Construction",
    titleAccent: "Partner",
    subtitle:
      "Connect with homeowners ready to build, renovate or extend—with clear project requests.",
    features: [
      { label: "Project Enquiries", icon: "hammer" },
      { label: "Grow Local Reach", icon: "chart" },
      { label: "Trusted Site Work", icon: "shield" },
      { label: "More Homeowners", icon: "home" },
    ],
  },
  {
    id: "home-loan",
    image: "/service-provider/home-loan.jpg",
    alt: "Home-loan advisor walking a customer through a purchase",
    eyebrow: "Become a",
    titleLead: "Home Loan",
    titleAccent: "Provider",
    subtitle:
      "Meet buyers when they’ve already found a home—and place your bank offer beside that moment.",
    features: [
      { label: "Qualified Loan Leads", icon: "bank" },
      { label: "Grow Branch Pipeline", icon: "chart" },
      { label: "Trusted Bank Profile", icon: "shield" },
      { label: "Reach More Buyers", icon: "users" },
    ],
  },
];

const INTERVAL_MS = 4800;

function FeatureIcon({ name }: { name: Feature["icon"] }) {
  const common = "h-[15px] w-[15px] sm:h-[17px] sm:w-[17px]";
  if (name === "calendar") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <rect x="3.5" y="5" width="17" height="15" rx="2.2" stroke="currentColor" strokeWidth="1.7" />
        <path d="M8 3.5v3M16 3.5v3M3.5 9.5h17" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="m10 14 1.6 1.6L15 12" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "chart") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <path d="M4 19h16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M7 16V11M12 16V8M17 16V5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "shield") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <path
          d="M12 3.5 19 6.5v5.2c0 4.3-2.9 7.4-7 8.8-4.1-1.4-7-4.5-7-8.8V6.5L12 3.5Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <path d="m9.5 12 1.8 1.8L15 10" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "users") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <circle cx="9" cy="9" r="2.4" stroke="currentColor" strokeWidth="1.7" />
        <circle cx="16" cy="10" r="2" stroke="currentColor" strokeWidth="1.7" />
        <path d="M4.5 17.5c.8-2.2 2.5-3.3 4.5-3.3s3.7 1.1 4.5 3.3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
        <path d="M13.2 14.5c.7-.5 1.6-.8 2.8-.8 1.7 0 3.1.8 3.8 2.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      </svg>
    );
  }
  if (name === "palette") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <path
          d="M12 4a8 8 0 1 0 0 16h1.2a2.2 2.2 0 0 0 2-3.1 2.2 2.2 0 0 1 2-3.3H18a6 6 0 0 0-6-9.6Z"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        />
        <circle cx="8.2" cy="10.2" r="1" fill="currentColor" />
        <circle cx="11.2" cy="7.8" r="1" fill="currentColor" />
        <circle cx="14.8" cy="9.2" r="1" fill="currentColor" />
      </svg>
    );
  }
  if (name === "home") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <path d="m4.5 11 7.5-6.5L19.5 11" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="M6.5 10.5V19h11v-8.5" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    );
  }
  if (name === "hammer") {
    return (
      <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
        <path d="m14 5 5 5-2.2 2.2-5-5L14 5Z" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
        <path d="m11.5 9.5-6 6L8 18l6-6" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" className={common} fill="none" aria-hidden>
      <rect x="4" y="7" width="16" height="11" rx="2" stroke="currentColor" strokeWidth="1.7" />
      <path d="M8 7V5.8A1.8 1.8 0 0 1 9.8 4h4.4A1.8 1.8 0 0 1 16 5.8V7" stroke="currentColor" strokeWidth="1.7" />
      <path d="M4 12h16" stroke="currentColor" strokeWidth="1.7" />
    </svg>
  );
}

function PropenuMark({ className = "h-7 w-auto" }: { className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-[#7CFF9C]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
          <path d="m4.5 11 7.5-6.5L19.5 11" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M6.5 10.5V19h11v-8.5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M10 19v-5h4v5" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="text-[17px] font-bold tracking-tight text-white">Propenu</span>
    </div>
  );
}

export default function ProviderHeroCarousel({
  variant = "page",
}: {
  variant?: "page" | "aside";
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(false);
  const slide = SLIDES[index];
  const isAside = variant === "aside";
  const waveId = isAside ? "provider-aside-wave" : "provider-page-wave";
  const glowId = isAside ? "provider-aside-glow" : "provider-page-glow";

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => {
      setReduceMotion(media.matches);
      if (media.matches) setPaused(true);
    };
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (paused || reduceMotion) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => window.clearInterval(id);
  }, [paused, reduceMotion]);

  return (
    <div
      className={`relative isolate overflow-hidden bg-[#0a2f24] ${
        isAside
          ? "rounded-[24px] shadow-[0_20px_50px_-28px_rgba(8,40,28,0.55)]"
          : "rounded-[22px] shadow-[0_24px_60px_-28px_rgba(8,40,28,0.55)]"
      }`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Become a Propenu service provider"
    >
      <div className={`relative ${isAside ? "px-4 pb-5 pt-4 sm:px-5 sm:pb-6 sm:pt-5" : ""}`}>
        {isAside ? (
          <div className="relative z-20 mb-3">
            <PropenuMark />
            <div key={`copy-${slide.id}`} className="mt-4 max-w-[340px]">
              <p className="text-[13px] font-medium text-white/85">{slide.eyebrow}</p>
              <h2 className="mt-1 text-[26px] font-bold leading-[1.12] tracking-tight text-white sm:text-[30px]">
                {slide.titleLead}{" "}
                <span className="text-[#7CFF9C]">{slide.titleAccent}</span>
              </h2>
              <p className="mt-2 text-[13px] leading-5 text-white/80">{slide.subtitle}</p>
            </div>
          </div>
        ) : null}

        <div
          className={`relative overflow-hidden ${
            isAside
              ? "mt-1 aspect-[5/3.4] rounded-[18px]"
              : "min-h-[320px] sm:min-h-[380px] lg:min-h-[440px]"
          }`}
        >
          {SLIDES.map((item, slideIndex) => {
            const active = slideIndex === index;
            return (
              <div
                key={item.id}
                className={`absolute inset-0 ${
                  reduceMotion ? "" : "transition-opacity duration-[900ms] ease-in-out"
                } ${active ? "opacity-100" : "pointer-events-none opacity-0"}`}
                aria-hidden={!active}
              >
                <Image
                  src={item.image}
                  alt={active ? item.alt : ""}
                  fill
                  priority={slideIndex === 0}
                  sizes={isAside ? "(min-width: 1024px) 420px, 90vw" : "(min-width: 1280px) 1120px, 100vw"}
                  className={`object-cover ${isAside ? "object-[center_22%]" : "object-[center_28%]"}`}
                />
              </div>
            );
          })}

          <div
            aria-hidden
            className="pointer-events-none absolute inset-0"
            style={{
              background: isAside
                ? "linear-gradient(105deg, rgba(6,34,26,0.08) 0%, rgba(6,34,26,0.05) 42%, rgba(8,52,38,0.72) 68%, rgba(6,42,32,0.92) 100%)"
                : "linear-gradient(90deg, rgba(8,36,28,0.18) 0%, rgba(8,36,28,0.08) 34%, rgba(10,58,42,0.55) 52%, rgba(8,52,38,0.92) 68%, rgba(6,42,32,0.96) 100%)",
            }}
          />
          {!isAside ? (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-[58%] bg-gradient-to-r from-black/45 via-black/20 to-transparent"
            />
          ) : (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-y-0 left-0 w-[55%] bg-gradient-to-r from-black/25 via-transparent to-transparent"
            />
          )}

          <svg
            aria-hidden
            className="pointer-events-none absolute inset-0 h-full w-full"
            viewBox="0 0 1200 640"
            preserveAspectRatio="none"
          >
            <defs>
              <linearGradient id={waveId} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#9dffb8" stopOpacity="0.15" />
                <stop offset="35%" stopColor="#5CFF8A" stopOpacity="0.95" />
                <stop offset="70%" stopColor="#27AE60" stopOpacity="0.85" />
                <stop offset="100%" stopColor="#9dffb8" stopOpacity="0.2" />
              </linearGradient>
              <filter id={glowId} x="-20%" y="-40%" width="140%" height="180%">
                <feGaussianBlur stdDeviation="6" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            <path
              d={
                isAside
                  ? "M-40,520 C220,420 380,610 620,500 C860,390 980,560 1240,470"
                  : "M520,-20 C610,90 540,210 620,320 C700,430 640,540 720,680"
              }
              fill="none"
              stroke={`url(#${waveId})`}
              strokeWidth={isAside ? 22 : 18}
              strokeLinecap="round"
              filter={`url(#${glowId})`}
              opacity="0.95"
            />
            <path
              d={
                isAside
                  ? "M-20,545 C240,445 400,630 640,520 C880,410 1000,580 1260,490"
                  : "M500,-20 C590,95 520,215 600,325 C680,435 620,545 700,680"
              }
              fill="none"
              stroke="#b8ffce"
              strokeWidth="3"
              strokeLinecap="round"
              opacity="0.75"
            />
          </svg>

          {isAside ? (
            <div
              key={`features-${slide.id}`}
              className="absolute inset-y-0 right-0 z-10 flex w-[54%] items-center pr-2.5 sm:w-[50%] sm:pr-3"
            >
              <div className="relative w-full">
                <div
                  aria-hidden
                  className="absolute left-[14px] top-3 bottom-3 w-px border-l border-dashed border-white/45"
                />
                <ul className="relative space-y-2">
                  {slide.features.map((feature) => (
                    <li key={`${slide.id}-${feature.label}`} className="relative">
                      <span
                        aria-hidden
                        className="absolute left-[10px] top-1/2 z-10 h-2 w-2 -translate-y-1/2 rounded-full bg-[#5CFF8A] shadow-[0_0_10px_rgba(92,255,138,0.9)]"
                      />
                      <div className="ml-6 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0d3b2e]/55 px-2.5 py-2 shadow-[0_8px_24px_-14px_rgba(0,0,0,0.55)] backdrop-blur-md sm:gap-2.5 sm:rounded-2xl sm:px-3 sm:py-2.5">
                        <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#27AE60] text-white shadow-[0_8px_18px_-8px_rgba(39,174,96,0.9)] sm:h-8 sm:w-8 sm:rounded-xl">
                          <FeatureIcon name={feature.icon} />
                        </span>
                        <p className="text-[11px] font-semibold leading-tight text-white sm:text-[13px]">
                          {feature.label}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <div className="relative z-10 grid h-full min-h-[320px] grid-cols-1 gap-6 p-5 sm:min-h-[380px] sm:p-7 lg:min-h-[440px] lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-8 lg:p-9">
              <div key={`copy-${slide.id}`} className="max-w-[520px]">
                <p className="text-[15px] font-medium text-white/90 sm:text-base">{slide.eyebrow}</p>
                <h2 className="mt-1 text-[28px] font-bold leading-[1.12] tracking-tight text-white sm:text-[34px] lg:text-[40px]">
                  {slide.titleLead}{" "}
                  <span className="text-[#7CFF9C]">{slide.titleAccent}</span>
                </h2>
                <p className="mt-3 max-w-[420px] text-[13px] leading-5 text-white/85 sm:text-sm sm:leading-6">
                  {slide.subtitle}
                </p>
              </div>
              <div key={`features-page-${slide.id}`} className="relative mx-auto w-full max-w-[360px] lg:ml-auto lg:mr-2">
                <div
                  aria-hidden
                  className="absolute left-[22px] top-5 bottom-5 w-px border-l border-dashed border-white/45"
                />
                <ul className="relative space-y-3">
                  {slide.features.map((feature) => (
                    <li key={`${slide.id}-${feature.label}`} className="relative">
                      <span
                        aria-hidden
                        className="absolute left-[17px] top-1/2 z-10 h-2.5 w-2.5 -translate-y-1/2 rounded-full bg-[#5CFF8A] shadow-[0_0_12px_rgba(92,255,138,0.9)]"
                      />
                      <div className="ml-8 flex items-center gap-3 rounded-2xl border border-white/15 bg-white/10 px-3.5 py-3 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.55)] backdrop-blur-md">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#27AE60] text-white shadow-[0_8px_18px_-8px_rgba(39,174,96,0.9)]">
                          <FeatureIcon name={feature.icon} />
                        </span>
                        <p className="text-sm font-semibold text-white sm:text-[15px]">{feature.label}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>

        <div
          className={`z-20 flex items-center justify-center gap-2 ${
            isAside ? "relative mt-4" : "absolute bottom-4 left-1/2 -translate-x-1/2"
          }`}
        >
          {SLIDES.map((item, dotIndex) => {
            const active = dotIndex === index;
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Show ${item.titleLead} slide`}
                aria-current={active ? "true" : undefined}
                onClick={() => setIndex(dotIndex)}
                className={`h-2.5 rounded-full transition-all duration-500 ${
                  active
                    ? "w-8 bg-[#5CFF8A] shadow-[0_0_12px_rgba(92,255,138,0.8)]"
                    : "w-2.5 bg-white/55 hover:bg-white/80"
                }`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

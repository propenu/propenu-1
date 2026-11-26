import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bell,
  ChartNoAxesColumnIncreasing,
  ChevronsRight,
  CirclePlay,
  ClipboardCheck,
  FilePenLine,
  HardHat,
  House,
  Rocket,
  ShieldCheck,
  Sofa,
  UsersRound,
  Wallet,
  Wrench,
  Zap,
} from "lucide-react";
import styles from "./ServiceProviderLandingPage.module.css";
import HeroPhotoRotation from "./HeroPhotoRotation";

const registrationPath = "/service-provider/register";

const heroBenefits = [
  { name: "Verified Leads", icon: ClipboardCheck },
  { name: "More Projects", icon: ChartNoAxesColumnIncreasing },
  { name: "Build Trust", icon: ShieldCheck },
  { name: "Grow Revenue", icon: Zap },
];

const bottomBenefits = [
  { title: "Reach Local Homeowners", detail: "Get real service requests in your city.", icon: ShieldCheck },
  { title: "Showcase Your Work", detail: "Build trust with photos and reviews.", icon: UsersRound },
  { title: "Manage Enquiries Easily", detail: "Track, respond and grow your business.", icon: Bell },
];

const journey = [
  { title: "Create Your Profile", description: "Tell us about your business, services, and service area.", icon: FilePenLine },
  { title: "Get Verified", description: "Complete a quick verification to build trust with customers.", icon: BadgeCheck },
  { title: "Start Receiving Leads", description: "Get genuine service requests and grow your business.", icon: Rocket },
];

const categories = [
  {
    title: "Home Loans",
    description: "Loan support, guidance and application assistance.",
    image: "/home-loan/home_loan.png",
    href: "/home-loans",
    icon: Wallet,
  },
  {
    title: "Interior Design",
    description: "Design, styling and space planning.",
    image: "/home-loan/interior.png",
    href: `${registrationPath}?service=interior`,
    icon: Sofa,
  },
  {
    title: "Construction & Renovation",
    description: "Build, renovate or expand your home.",
    image: "/home-loan/construction.jpeg",
    href: `${registrationPath}?service=construction`,
    icon: HardHat,
  },
  {
    title: "Home Care",
    description: "Repair, maintenance and general home services.",
    image: "/service-provider/home-care.jpg",
    href: "/home-care",
    icon: Wrench,
  },
];

function HeroBenefits() {
  return (
    <ul className={styles.heroBenefits}>
      {heroBenefits.map(({ name, icon: Icon }) => (
        <li key={name} className="flex items-center gap-2 whitespace-nowrap font-semibold">
          <Icon aria-hidden="true" className={styles.heroBenefitIcon} />
          {name}
        </li>
      ))}
    </ul>
  );
}

function FloatingServiceCards() {
  return (
    <div className={styles.floating}>
      <svg aria-hidden="true" viewBox="0 0 270 255" preserveAspectRatio="none" className={styles.neon}>
        <defs>
          <linearGradient id="provider-neon" x1="0" y1="0" x2="0" y2="1">
            <stop stopColor="#80ff79" stopOpacity="0" />
            <stop offset=".14" stopColor="#a4ff92" />
            <stop offset=".78" stopColor="#72ff70" />
            <stop offset="1" stopColor="#c7ffad" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M88 1 C14 2 -25 56 34 102 S123 174 101 222 Q89 243 59 255" className={styles.neonMain} />
        <path d="M36 104 C24 75 36 46 58 46 H66 M64 131 C63 110 73 89 85 89 H93 M88 153 C87 140 96 133 110 133 H118 M102 176 C111 185 120 176 129 176 H137" className={styles.neonBranches} />
        <g fill="#c9ffb8" className={styles.neonNodes}>
          <circle cx="58" cy="46" r="2.4" />
          <circle cx="85" cy="89" r="2.4" />
          <circle cx="110" cy="133" r="2.4" />
          <circle cx="129" cy="176" r="2.4" />
        </g>
      </svg>
      {categories.map(({ title, href, icon: Icon }) => (
        <Link key={title} href={href} className={styles.floatingCard}>
          <Icon aria-hidden="true" className={styles.floatingIcon} />
          <span>{title}</span>
        </Link>
      ))}
    </div>
  );
}

function HeroBottomBenefits() {
  return (
    <ul className={`${styles.container} ${styles.benefitStrip}`}>
      {bottomBenefits.map(({ title, detail, icon: Icon }) => (
        <li key={title} className={styles.stripItem}>
          <span className={styles.stripIcon}><Icon aria-hidden="true" /></span>
          <div>
            <h2 className="font-extrabold leading-tight">{title}</h2>
            <p className={`mt-1 leading-tight ${styles.bodyText}`}>{detail}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

function ProviderHero() {
  return (
    <section aria-labelledby="provider-heading" className={styles.hero}>
      <div className={styles.heroVisual}>
        <HeroPhotoRotation />
        <FloatingServiceCards />
      </div>
      <div className={`${styles.container} ${styles.heroMain}`}>
        <div className={styles.heroCopy}>
          <p className={styles.badge}>For Service Professionals</p>
          <h1 id="provider-heading" className={styles.heroTitle}>
            Find Your Next Customer{" "}
            <span className={styles.titleLine}>with <span className={styles.lightAccent}>Propenu</span></span>
          </h1>
          <p className={styles.heroDescription}>
            Get genuine property service requests from homebuyers and homeowners across India.
          </p>
          <HeroBenefits />
          <div className={styles.actions}>
            <Link href={registrationPath} className={`${styles.button} ${styles.heroButton}`}>
              Become a Service Provider <ArrowRight aria-hidden="true" />
            </Link>
            <a href="#provider-plan" className={styles.videoLink}>
              <CirclePlay aria-hidden="true" /> See How It Works
            </a>
          </div>
        </div>
      </div>
      <HeroBottomBenefits />
    </section>
  );
}

function JourneyStep({ step, number }: { step: (typeof journey)[number]; number: number }) {
  const { icon: Icon } = step;
  return (
    <li className={styles.step}>
      <span className={styles.stepNumber} aria-hidden="true">{number}</span>
      <div className={styles.stepBody}>
        <span className={styles.stepIcon}><Icon aria-hidden="true" /></span>
        <div>
          <h3 className="font-extrabold leading-tight">{step.title}</h3>
          <p className={`mt-1.5 leading-snug ${styles.bodyText}`}>{step.description}</p>
        </div>
      </div>
      {number < journey.length && <ChevronsRight aria-hidden="true" className={styles.stepArrow} />}
    </li>
  );
}

function ProviderJourney() {
  return (
    <section id="provider-plan" className={`${styles.container} ${styles.journey} scroll-mt-24`}>
      <h2 className={styles.journeyHeading}>
        <span>A Simple <strong className={styles.accent}>3-Step Journey</strong> to Get Started</span>
      </h2>
      <ol className={styles.steps}>
        {journey.map((step, index) => <JourneyStep key={step.title} step={step} number={index + 1} />)}
      </ol>
    </section>
  );
}

function ServiceCategoryCard({ category }: { category: (typeof categories)[number] }) {
  return (
    <Link href={category.href} className={styles.categoryCard}>
      <span className={styles.categoryImage}>
        <Image src={category.image} alt="" fill sizes="(min-width: 1200px) 112px, 75px" className="object-cover" />
      </span>
      <span className="min-w-0">
        <span className="block font-extrabold leading-tight">{category.title}</span>
        <span className={styles.categoryDescription}>{category.description}</span>
      </span>
    </Link>
  );
}

function ServiceCategories() {
  return (
    <section aria-labelledby="service-categories" className={`${styles.container} ${styles.categories}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="service-categories" className={styles.sectionTitle}>Our Service Categories</h2>
        <Link href="/explore-properties" className={styles.exploreLink}>
          Explore All Services <ArrowRight aria-hidden="true" />
        </Link>
      </div>
      <div className={styles.categoryGrid}>
        {categories.map((category) => <ServiceCategoryCard key={category.title} category={category} />)}
      </div>
    </section>
  );
}

function ProviderCTA() {
  return (
    <section className={`${styles.container} ${styles.ctaWrap}`}>
      <div className={styles.cta}>
        <House aria-hidden="true" className={styles.ctaIcon} strokeWidth={1.3} />
        <div className="min-w-0 flex-1">
          <h2 className="font-extrabold leading-tight">Ready to Take Your Business to the Next Level?</h2>
          <p className={`mt-1 leading-snug ${styles.bodyText}`}>Join Propenu as a trusted service provider and connect with thousands of homeowners in your city.</p>
        </div>
        <Link href={registrationPath} className={styles.button}>
          Join the Provider Network <ArrowRight aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}

export default function ServiceProviderLandingPage() {
  return (
    <main className={styles.landing}>
      <ProviderHero />
      <ProviderJourney />
      <ServiceCategories />
      <ProviderCTA />
    </main>
  );
}

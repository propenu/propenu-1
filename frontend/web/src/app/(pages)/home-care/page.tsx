import type { Metadata } from "next";
import Image from "next/image";
import { Clock, Leaf, Sparkles } from "lucide-react";
import styles from "./HomeCare.module.css";

export const metadata: Metadata = {
  title: "Home Care | Propenu",
  description:
    "Find trusted professionals for cleaning, plumbing, electrical work, and all your home service needs.",
};

const benefits = [
  { label: "100% Customer Satisfaction", Icon: Sparkles },
  { label: "Flexible Booking Options", Icon: Clock },
  { label: "Safe & Eco-Friendly", Icon: Leaf },
];

export default function HomeCarePage() {
  return (
    <main className={styles.hero}>
      <Image
        src="/service-provider/home-care-room.png"
        alt=""
        fill
        preload
        sizes="100vw"
        className={styles.room}
      />
      <Image
        src="/service-provider/home-care-professional.png"
        alt=""
        width={298}
        height={595}
        sizes="(max-width: 767px) 35vw, 21vw"
        className={styles.professional}
      />
      <div className={styles.content}>
        <p className={styles.status}>Coming Soon</p>
        <h1 className={styles.title}>
          <span>From Cleaning to Repairs,</span>{" "}
          <span>We&apos;ve Got You Covered</span>
        </h1>
        <p className={styles.description}>{metadata.description}</p>
        <a
          className={styles.cta}
          href="mailto:contact@propenu.com?subject=Propenu%20Home%20Care%20updates&body=Please%20keep%20me%20updated%20about%20the%20Home%20Care%20launch."
        >
          Keep Me Updated
        </a>
        <ul className={styles.benefits}>
          {benefits.map(({ label, Icon }) => (
            <li key={label}>
              <Icon aria-hidden="true" strokeWidth={1.65} />
              {label}
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

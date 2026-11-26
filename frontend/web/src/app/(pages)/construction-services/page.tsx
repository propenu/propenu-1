import type { Metadata } from "next";
import Image from "next/image";
import { DoorClosed, Fence, PanelsTopLeft } from "lucide-react";
import styles from "./ConstructionServices.module.css";

const description =
  "Estimate your building costs, discover construction companies and find services that match your home requirements.";

export const metadata: Metadata = {
  title: "Construction & Renovation | Propenu",
  description,
};

const features = [
  { label: "Door", detail: "Solid Wood Door", Icon: DoorClosed, position: styles.door },
  { label: "Balcony", detail: "Clear float glass", Icon: Fence, position: styles.balcony },
  { label: "Window", detail: "Floor-to-ceiling", Icon: PanelsTopLeft, position: styles.window },
];

export default function ConstructionServicesPage() {
  return (
    <main className={styles.hero}>
      <div className={styles.visual}>
        <Image
          src="/service-provider/construction-hero.png"
          alt="Modern two-story home at sunset"
          fill
          preload
          sizes="100vw"
          className={styles.house}
        />
        <ul className={styles.features} aria-label="Featured home details">
          {features.map(({ label, detail, Icon, position }) => (
            <li key={label} className={position}>
              <span className={styles.icon}><Icon aria-hidden="true" /></span>
              <span className={styles.featureText}>
                <span>{label}</span>
                <strong>{detail}</strong>
              </span>
            </li>
          ))}
        </ul>
      </div>
      <div className={styles.content}>
        <p className={styles.status}>Coming Soon</p>
        <h1 className={styles.title}>
          <span>Your Home. Your Budget.</span>{" "}
          <span>Your Construction Partner.</span>
        </h1>
        <p className={styles.description}>{description}</p>
        <a
          className={styles.cta}
          href="mailto:contact@propenu.com?subject=Propenu%20Construction%20and%20Renovation%20updates&body=Please%20keep%20me%20updated%20about%20the%20Construction%20and%20Renovation%20launch."
        >
          Keep Me Updated
        </a>
      </div>
    </main>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import styles from "./InteriorDesigner.module.css";

const description =
  "Explore interior designers, compare their projects and services, and connect with the right experts for your home.";

export const metadata: Metadata = {
  title: "Interior Design | Propenu",
  description,
};

const logos = [
  { name: "D’LIFE", file: "interior-dlife.png", width: 124, height: 42 },
  { name: "Houzz", file: "interior-houzz.png", width: 148, height: 49 },
  { name: "Decorpot", file: "interior-decorpot.png", width: 144, height: 39 },
];

export default function InteriorDesignerPage() {
  return (
    <main className={styles.hero}>
      <div className={styles.content}>
        <p className={styles.status}>Coming Soon</p>
        <h1 className={styles.title}>
          <span>Explore Interior Designers.</span>{" "}
          <span>Find Your Perfect Match.</span>
        </h1>
        <p className={styles.description}>{description}</p>
        <a
          className={styles.cta}
          href="mailto:contact@propenu.com?subject=Propenu%20Interior%20Design%20updates&body=Please%20keep%20me%20updated%20about%20the%20Interior%20Design%20launch."
        >
          Keep Me Updated
        </a>
      </div>
      <div className={styles.scene} aria-hidden="true">
        <Image src="/service-provider/interior-pendants.png" alt="" width={103} height={297} className={styles.pendants} />
        <Image src="/service-provider/interior-plant.png" alt="" width={275} height={510} className={styles.plant} />
        <Image src="/service-provider/interior-sofa.png" alt="" width={865} height={368} preload className={styles.sofa} />
      </div>
      <div className={styles.brandStrip}>
        <div className={styles.logoViewport}>
          <div className={styles.logoTrack}>
            {[false, true].map((duplicate) => (
              <ul
                key={String(duplicate)}
                className={styles.logos}
                aria-label={duplicate ? undefined : "Interior design brands"}
                aria-hidden={duplicate || undefined}
              >
                {logos.map(({ name, file, width, height }) => (
                  <li key={name}>
                    <Image src={`/service-provider/${file}`} alt={duplicate ? "" : name} width={width} height={height} />
                  </li>
                ))}
              </ul>
            ))}
          </div>
        </div>
        <div className={styles.brandDots} aria-hidden="true">
          <span />
          <span />
          <span />
          <span />
        </div>
      </div>
    </main>
  );
}

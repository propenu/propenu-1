import type { ReactNode } from "react";
import ProviderPromoPanel from "./promo/ProviderPromoPanel";

export default function RegistrationLayout({
  service,
  children,
}: {
  service: "home-loan" | "interior" | "construction";
  children: ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-[radial-gradient(ellipse_at_90%_0%,#effaf3,transparent_52%),radial-gradient(ellipse_at_100%_65%,#e0f8e9,transparent_37%),linear-gradient(155deg,#cbe9e2_20%,#a7dfc3_72%,#67cc8d)] text-[#09271c]">
      <div className="grid min-h-dvh lg:grid-cols-[50.6%_minmax(0,1fr)]">
        <ProviderPromoPanel key={service} registrationLayout initialSlide={service} />
        <section aria-label="Service provider registration" className="flex items-start justify-center px-4 py-6 sm:px-8 lg:justify-start lg:pt-[clamp(1.5rem,1.75vw,2rem)] lg:pr-[4.45vw] lg:pb-[clamp(1.5rem,2.4vw,2.75rem)] lg:pl-[2vw]">
          <div className="w-full max-w-3xl rounded-[24px] border border-[#d7e9e0] bg-[#fdfefd] px-[clamp(1.25rem,2.35vw,2.625rem)] py-4 shadow-[0_32px_64px_-30px_#08674150]">
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}

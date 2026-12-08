import type { Metadata } from "next";
import "./global.css";
import "leaflet/dist/leaflet.css";
import ClientProviders from "@/app/clientLayout"; // client component – used inside <body>
import Script from "next/script";
import { SpeedInsights } from "@vercel/speed-insights/next"
import UserJourneyTracker from "@/components/tracking/UserJourneyTracker";
import { absoluteSiteUrl, DEFAULT_OG_IMAGE, SITE_URL } from "@/utilies/siteUrl";

const ENABLE_GTM = process.env.NODE_ENV === "production";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: "Propenu",
  title: {
    default: "Propenu | Smart, Trusted & Verified Real Estate Platform",
    template: "%s",
  },
  description:
    "Post your property on Propenu and sell smarter. Verified listings, genuine buyers, and a completely spam-free experience.",
  keywords: [
    "Real Estate",
    "Property Management",
    "Tenant Portal",
    "Rental Management",
    "Lease Management",
    "Real Estate Dashboard",
  ],
  openGraph: {
    title: "Propenu | Smart, Trusted & Verified Real Estate Platform",
    description:
      "Post your property on Propenu and sell smarter. Verified listings, genuine buyers, and a completely spam-free experience.",
    siteName: "Propenu",
    type: "website",
    images: [
      {
        url: absoluteSiteUrl(DEFAULT_OG_IMAGE),
        width: 318,
        height: 93,
        alt: "Propenu real estate platform",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Propenu | Smart, Trusted & Verified Real Estate Platform",
    description:
      "Post your property on Propenu and sell smarter. Verified listings, genuine buyers, and a completely spam-free experience.",
    images: [absoluteSiteUrl(DEFAULT_OG_IMAGE)],
  },
  appLinks: {
    ios: {
      url: "propenu://",
      app_name: "Propenu",
    },
    android: {
      package: "com.propenu.app",
      url: "propenu://",
      app_name: "Propenu",
    },
    web: {
      url: absoluteSiteUrl("/"),
      should_fallback: true,
    },
  },
};

const ORGANIZATION_JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${absoluteSiteUrl("/")}#organization`,
      name: "Propenu",
      url: absoluteSiteUrl("/"),
      logo: absoluteSiteUrl(DEFAULT_OG_IMAGE),
      sameAs: [
        "https://www.linkedin.com/company/propenu",
        "https://www.instagram.com/propenu",
        "https://www.facebook.com/profile.php?id=61584609591479",
        "https://www.youtube.com/@Propenu",
        "https://x.com/propenu",
        "https://play.google.com/store/apps/details?id=com.propenu.app",
        "https://apps.apple.com/in/app/propenu/id6762111856",
      ],
    },
    {
      "@type": "WebSite",
      "@id": `${absoluteSiteUrl("/")}#website`,
      name: "Propenu",
      url: absoluteSiteUrl("/"),
      publisher: { "@id": `${absoluteSiteUrl("/")}#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(ORGANIZATION_JSON_LD) }}
        />
        <meta
          name="msvalidate.01"
          content="45124C07DE0224D7D653C8D2B5EDA257"
        />
        <meta
          name="p:domain_verify"
          content="f80dc643708108d5908cbac2e3da68d4"
        />

        {ENABLE_GTM && (
          <Script id="google-tag-manager" strategy="beforeInteractive">
            {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-TJMKXQR5');`}
          </Script>
        )}
        <Script
          src="https://checkout.razorpay.com/v1/checkout.js"
          strategy="afterInteractive"
        />
      </head>

      {/* Only head & body may be direct children of html */}
      <body
        suppressHydrationWarning
        className="antialiased"
      >
        {ENABLE_GTM && (
          <noscript>
            <iframe
              src="https://www.googletagmanager.com/ns.html?id=GTM-TJMKXQR5"
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
            />
          </noscript>
        )}
        <ClientProviders><UserJourneyTracker />{children}</ClientProviders>
          <SpeedInsights />
      </body>
    </html>
  );
}

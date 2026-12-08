export const dynamic = "force-dynamic";

import type { Metadata } from "next";
import HomeClient from "./HomeClient";
import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata: Metadata = buildPageMetadata({
  title: "Propenu | Smart, Trusted & Verified Real Estate Platform",
  description:
    "Propenu is a smart, trusted and verified real estate platform to buy, sell and rent property in India. Verified listings, genuine buyers and a spam-free experience.",
  path: "/",
});

export default function Home() {
  return (
    <>
      {/* Server-rendered so search engines see what the homepage is about. */}
      <section className="sr-only">
        <h1>Propenu – Buy, Sell &amp; Rent Verified Properties in India</h1>
        <p>
          Propenu is a smart, trusted and verified real estate platform. Explore
          verified listings from owners, agents and builders, discover new
          projects, post your property for free, and connect with genuine buyers
          and tenants in a spam-free experience.
        </p>
      </section>
      <HomeClient />
    </>
  );
}

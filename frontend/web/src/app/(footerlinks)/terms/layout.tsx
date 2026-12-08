import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata = buildPageMetadata({
  title: "Terms & Conditions | Propenu",
  description:
    "Read the terms and conditions for using the Propenu real estate platform, website and mobile apps.",
  path: "/terms",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

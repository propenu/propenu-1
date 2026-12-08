import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata = buildPageMetadata({
  title: "About Propenu | Our Mission & Story",
  description:
    "Learn about Propenu, India's PropTech platform making buying, selling and renting property simpler through verified listings, trusted services and transparency.",
  path: "/about",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

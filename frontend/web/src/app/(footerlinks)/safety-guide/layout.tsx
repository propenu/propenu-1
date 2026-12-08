import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata = buildPageMetadata({
  title: "Safety Guide | Propenu",
  description:
    "Tips to stay safe while buying, selling or renting property on Propenu, and how to spot and report fraudulent listings.",
  path: "/safety-guide",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

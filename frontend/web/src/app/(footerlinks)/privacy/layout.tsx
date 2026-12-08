import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata = buildPageMetadata({
  title: "Privacy Policy | Propenu",
  description:
    "Read the Propenu privacy policy to understand how we collect, use and protect your personal information.",
  path: "/privacy",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

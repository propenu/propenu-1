import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata = buildPageMetadata({
  title: "Help Center & FAQs | Propenu",
  description:
    "Get answers to common questions for buyers, owners, tenants, agents and builders on Propenu, or contact our support team by call, WhatsApp or email.",
  path: "/help-center",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

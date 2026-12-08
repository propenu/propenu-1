import { buildPageMetadata } from "@/utilies/pageMetadata";

export const metadata = buildPageMetadata({
  title: "Properties for Sale & Rent | Verified Listings | Propenu",
  description:
    "Browse verified residential, commercial, land and agricultural properties for sale and rent on Propenu. Filter by city, locality, budget and more.",
  path: "/properties",
});

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}

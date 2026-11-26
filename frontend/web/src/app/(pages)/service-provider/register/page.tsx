import type { Metadata } from "next";
import ProviderRegistration from "@/components/serviceProvider/ProviderRegistration";
import BusinessProviderRegistration from "@/components/serviceProvider/InteriorProviderRegistration";

export const metadata: Metadata = {
  title: "Service provider registration",
  description:
    "Register your company with Propenu so homebuyers can discover your service.",
};

type PageProps = {
  searchParams?: Promise<{ service?: string | string[] }> | { service?: string | string[] };
};

export default async function ServiceProviderRegisterPage({ searchParams }: PageProps) {
  const params = searchParams instanceof Promise ? await searchParams : searchParams;
  const raw = params?.service;
  const service = Array.isArray(raw) ? raw[0] : raw;

  if (service === "interior" || service === "construction") {
    return <BusinessProviderRegistration key={service} service={service} />;
  }

  return <ProviderRegistration />;
}

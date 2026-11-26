"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import InteriorProviderDashboard from "@/components/serviceProvider/InteriorProviderDashboard";
import {
  clearServiceProviderAuth,
  providerAuthFromAccount,
  providerLandingPath,
  providerServices,
  readServiceProviderAuth,
  writeServiceProviderAuth,
  type ProviderAccount,
  type ProviderService,
  type ServiceProviderAuth,
} from "@/utilies/serviceProviderAuth";

const API = process.env.NEXT_PUBLIC_API_URL;
const registrationServices = Object.keys(providerServices) as ProviderService[];

export default function ServiceProviderAccountPage() {
  return (
    <Suspense fallback={<div aria-busy="true" className="min-h-40 bg-[#f7fbf8]" />}>
      <ProviderAccountView />
    </Suspense>
  );
}

function ProviderAccountView() {
  const router = useRouter();
  const requestedService = useSearchParams().get("service");
  const [auth, setAuth] = useState<ServiceProviderAuth | null>(null);
  const [provider, setProvider] = useState<ProviderAccount | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const current = readServiceProviderAuth();
    if (!current) {
      setLoading(false);
      setAuth(null);
      return;
    }
    setAuth(current);
    const controller = new AbortController();
    let pending = false;
    let initialLoad = true;
    const refresh = async () => {
      if (pending || controller.signal.aborted || readServiceProviderAuth()?.token !== current.token) return;
      pending = true;
      try {
        const res = await fetch(`${API}/api/users/service-providers/${current.providerId}`, {
          headers: { Authorization: `Bearer ${current.token}` },
          cache: "no-store",
          signal: controller.signal,
        });
        const data = await res.json().catch(() => ({}));
        if (controller.signal.aborted || readServiceProviderAuth()?.token !== current.token) return;
        if (!res.ok || !data.provider) {
          if ([401, 403, 404].includes(res.status)) {
            clearServiceProviderAuth();
            setAuth(null);
            setProvider(null);
            setError(data.message || "Unable to load your account");
            return;
          }
          throw new Error(data.message || "Unable to load your account");
        }
        setProvider(data.provider);
        setError("");
      } catch (err) {
        if (!controller.signal.aborted && initialLoad) {
          setError(err instanceof Error ? err.message : "Unable to load your account");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
        pending = false;
        initialLoad = false;
      }
    };
    const refreshVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    void refresh();
    const timer = window.setInterval(refreshVisible, 5000);
    window.addEventListener("focus", refreshVisible);
    document.addEventListener("visibilitychange", refreshVisible);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refreshVisible);
      document.removeEventListener("visibilitychange", refreshVisible);
    };
  }, []);

  useEffect(() => {
    if (!auth || !provider) return;
    const current = readServiceProviderAuth();
    if (current?.token !== auth.token) return;
    const next = providerAuthFromAccount(current, provider, requestedService || current.activeService);
    if (JSON.stringify(current) !== JSON.stringify(next)) writeServiceProviderAuth(next);
    const destination = providerLandingPath(next.activeService);
    if (requestedService && !(requestedService === "interior" && next.activeService === "interior")) {
      router.replace(destination);
    }
  }, [auth, provider, requestedService, router]);

  const logout = () => {
    clearServiceProviderAuth();
    setAuth(null);
    setProvider(null);
    router.push("/service-provider");
  };

  const account = auth && provider ? providerAuthFromAccount(auth, provider, requestedService || auth.activeService) : null;
  const activeService = account?.activeService;
  const serviceName = activeService ? providerServices[activeService].name : "";
  const serviceEntry = activeService ? provider?.services?.find((item) => item.service === activeService) : undefined;
  const companyName = (activeService === "home_loan" ? serviceEntry?.bank?.name : serviceEntry?.details?.companyName)
    || provider?.profile?.fullName || auth?.fullName || "Service provider";

  if (!loading && !error && provider && serviceEntry && activeService === "interior" && (!requestedService || requestedService === "interior")) {
    return <InteriorProviderDashboard provider={provider} entry={serviceEntry} companyName={companyName} />;
  }

  return (
    <main className="min-h-screen bg-[#f7fbf8] px-4 py-8 text-[#183222] sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl space-y-4">
        <Link href="/service-provider" className="text-sm font-semibold text-[#1f8f4d]">
          ← Service provider
        </Link>

        {loading ? (
          <div className="h-40 animate-pulse rounded-2xl bg-white" />
        ) : error ? (
          <section className="rounded-2xl border border-[#e6eee8] bg-white p-6">
            <p className="text-sm font-semibold text-[#b42318]">{error}</p>
            <Link href="/service-provider" className="mt-3 inline-block text-sm font-semibold text-[#1f8f4d]">Back to partner page</Link>
          </section>
        ) : !auth ? (
          <section className="rounded-2xl border border-[#e6eee8] bg-white p-6">
            <h1 className="text-xl font-semibold text-[#143326]">Provider login needed</h1>
            <p className="mt-2 text-sm text-[#5d6b63]">
              Sign in with the phone number you used when you registered as a service provider.
            </p>
            <Link
              href="/service-provider"
              className="mt-4 inline-flex rounded-lg bg-[#27AE60] px-4 py-2.5 text-sm font-semibold text-white"
            >
              Back to partner page
            </Link>
          </section>
        ) : requestedService ? (
          <div aria-busy="true" className="h-40 animate-pulse rounded-2xl bg-white" />
        ) : (
          <section className="rounded-2xl border border-[#e6eee8] bg-white p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1f8f4d]">
              {serviceName ? `${serviceName} provider` : "Provider account"}
            </p>
            <h1 className="mt-1 text-2xl font-semibold text-[#143326]">
              {companyName}
            </h1>
            <p className="mt-1 text-sm text-[#5d6b63]">{provider?.phone || auth.phone}</p>
            <p className="mt-1 text-sm text-[#5d6b63]">{provider?.profile?.email || "—"}</p>
            <p className="mt-1 text-sm text-[#5d6b63]">
              {[provider?.profile?.city, provider?.profile?.state].filter(Boolean).join(", ") || "—"}
            </p>

            {account && (account.services?.length ?? 0) > 1 && (
              <nav aria-label="Your registered services" className="mt-5 flex flex-wrap gap-2">
                {account.services?.map((service) => (
                  <Link
                    key={service}
                    href={providerLandingPath(service)}
                    onClick={() => writeServiceProviderAuth({ ...account, activeService: service })}
                    aria-current={service === activeService ? "page" : undefined}
                    className={`rounded-lg border px-3 py-2 text-sm font-semibold ${service === activeService ? "border-[#27AE60] bg-[#eef8f1] text-[#143326]" : "border-[#dbe6df] text-[#1f8f4d]"}`}
                  >
                    {providerServices[service].name}
                  </Link>
                ))}
              </nav>
            )}

            {serviceEntry ? <div className="mt-5 space-y-1 rounded-xl bg-[#f7fbf8] px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#7b8b82]">
                {serviceName} application
              </p>
              <p className="text-sm text-[#5d6b63]">
                Status: {String(serviceEntry.status || "draft").replace(/_/g, " ")}
              </p>
              {serviceEntry.details?.yearEstablished && <p className="text-sm text-[#5d6b63]">Established {serviceEntry.details.yearEstablished}</p>}
              {serviceEntry.details?.serviceLocation && <p className="text-sm text-[#5d6b63]">Service locations: {serviceEntry.details.serviceLocation}</p>}
            </div> : <p className="mt-5 text-sm text-[#5d6b63]">Choose a service to start your registration.</p>}

            <div className="mt-5 flex flex-wrap gap-2">
              {registrationServices
                .filter((service) => !account?.services?.includes(service))
                .map((service) => (
                  <Link key={service} href={providerServices[service].registrationPath} className="rounded-lg border border-[#dbe6df] px-4 py-2.5 text-sm font-semibold text-[#1f8f4d]">
                    Add {providerServices[service].name}
                  </Link>
                ))}
            </div>

            <button
              type="button"
              onClick={logout}
              className="mt-5 rounded-lg border border-[#dbe6df] px-4 py-2.5 text-sm font-semibold text-[#183222]"
            >
              Log out
            </button>
          </section>
        )}
      </div>
    </main>
  );
}

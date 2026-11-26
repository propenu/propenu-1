"use client";

import Link from "next/link";
import { useState } from "react";
import {
  CalendarDays, Eye, Inbox, LayoutDashboard,
  LogOut, MapPin, X,
} from "lucide-react";
import {
  providerServices, type ProviderAccount, type ProviderServiceEntry,
} from "@/utilies/serviceProviderAuth";

const sections = [
  { id: "overview", label: "Overview", Icon: LayoutDashboard },
  { id: "enquiries", label: "Enquiries", Icon: Inbox },
] as const;

const documents = [
  { kind: "pan", label: "PAN" },
  { kind: "gst", label: "GST" },
  { kind: "business_registration", label: "Business registration" },
] as const;

const approvalTimeFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

const applicationMessages: Record<string, string> = {
  draft: "Complete your application to send it for review.",
  submitted: "Your application has been received and is awaiting review.",
  under_review: "Propenu is reviewing your application.",
  approved: "Your Interior Design application has been approved.",
  rejected: "Your application was not approved. Contact Propenu support for next steps.",
};

const section = "min-w-0 border-t border-[#dce7e0] pt-5";
const heading = "mb-4 text-lg font-semibold tracking-tight text-[#113124]";

function CompanyMark({ logo, name }: { logo?: string; name: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((word) => word[0]).join("");
  return (
    <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-md bg-[#f5f7f5] text-2xl font-bold text-[#14653a] sm:size-28">
      {logo ? (
        // Uploaded assets are served by the provider's configured asset host.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={logo} alt={`${name} logo`} className="size-full object-contain p-2" />
      ) : <span aria-hidden="true">{initials}</span>}
    </div>
  );
}

function PortfolioImages({ items }: { items: { url?: string; name?: string }[] }) {
  return items.length ? (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
      {items.map(({ url, name }, index) => url && (
        <li key={`${url}-${index}`}>
          <a href={url} target="_blank" rel="noopener noreferrer" aria-label={`Open ${name || `portfolio image ${index + 1}`}`} className="group block overflow-hidden rounded-xl bg-[#eff8ee] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#087b3f]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt={name || `Portfolio project ${index + 1}`} loading="lazy" className="aspect-square w-full object-cover transition-transform duration-300 motion-reduce:transition-none group-hover:scale-105" />
          </a>
        </li>
      ))}
    </ul>
  ) : <p className="text-sm text-[#506358]">No project photos uploaded yet.</p>;
}

export default function InteriorProviderDashboard({ provider, entry, companyName }: {
  provider: ProviderAccount;
  entry: ProviderServiceEntry;
  companyName: string;
}) {
  const [activeSection, setActiveSection] = useState<(typeof sections)[number]["id"]>("overview");
  const showingOverview = activeSection === "overview";
  const details = entry.details;
  const profile = provider.profile;
  const portfolio = (details?.portfolio ?? []).filter((item) => item?.url);
  const city = [profile?.city, profile?.state].filter(Boolean).join(", ");
  let status = entry.status || "draft";
  const approvedCount = documents.filter(({ kind }) => provider.interiorVerification?.[kind]?.status === "approved").length;
  if ((status === "submitted" || status === "under_review") && approvedCount === documents.length) {
    status = "approved";
  } else if (status === "submitted" && approvedCount > 0) {
    status = "under_review";
  }
  const statusLabel = status.replace(/_/g, " ");

  return (
    <main className="min-h-screen bg-white text-[#113124] lg:grid lg:grid-cols-[14rem_minmax(0,1fr)]">
      <aside className="border-b border-[#d7e8de] bg-white px-3 py-4 lg:border-r lg:border-b-0">
        <nav aria-label="Dashboard sections" className="flex gap-1 overflow-x-auto lg:sticky lg:top-20 lg:flex-col">
          {sections.map(({ id, label, Icon }) => (
            <button key={id} type="button" aria-pressed={id === activeSection} aria-controls="provider-dashboard-content" onClick={() => setActiveSection(id)} className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-xl px-3 text-left text-sm font-semibold hover:bg-[#e6f8ef] focus-visible:bg-[#e6f8ef] ${id === activeSection ? "bg-[#d6f5e4] text-[#0d5d34]" : ""}`}>
              <Icon size={18} aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>
      </aside>
      <div id="provider-dashboard-content" className="mx-auto w-full max-w-[92rem] px-4 py-7 sm:px-8 lg:py-9">
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{showingOverview ? "Interior Design Dashboard" : "Enquiries"}</h1>
            {showingOverview && <p className="mt-1 text-base text-[#506358]">Welcome, {companyName}</p>}
          </div>
        </header>
        {showingOverview && <section aria-label="Application status" className="mt-6 flex flex-wrap items-center gap-3 border-t border-[#dce7e0] pt-4">
          <strong className={`rounded-full px-3 py-1 text-sm capitalize ${status === "approved" ? "bg-[#b6e8cb] text-[#145233]" : "bg-[#ffe5aa] text-[#664000]"}`}>{statusLabel}</strong>
          <p className="text-sm font-medium">{applicationMessages[status] || "Check your application status here."}</p>
          {status === "draft" && <Link className="text-sm font-semibold underline" href={providerServices.interior.registrationPath}>Continue registration</Link>}
        </section>}

        <div className={showingOverview ? "mt-6 grid gap-5 xl:grid-cols-[1.25fr_1fr]" : "mt-6"}>
          {showingOverview && <section id="company" className={section}>
            <h2 className={heading}>Company overview</h2>
            <div className="flex flex-wrap items-start gap-4">
              <CompanyMark logo={details?.logo?.url} name={companyName} />
              <div className="min-w-0 space-y-2.5 text-sm text-[#415649]">
                <h3 className="text-lg font-bold text-[#113124]">{companyName}</h3>
                {city && <p className="flex items-center gap-2"><MapPin size={16} aria-hidden="true" />{city}</p>}
                {details?.yearEstablished && <p className="flex items-center gap-2"><CalendarDays size={16} aria-hidden="true" />Established {details.yearEstablished}</p>}
                {details?.serviceLocation && <p>Service areas: {details.serviceLocation}</p>}
                {provider.phone && <p>Phone: {provider.phone}</p>}
                {profile?.email && <p className="break-all">Email: {profile.email}</p>}
              </div>
            </div>
          </section>}
          {showingOverview && <section id="verification" className={section}>
            <h2 className={heading}>Verification</h2>
            <ul className="divide-y divide-[#e1ece6]">
              {documents.map(({ kind, label }) => {
                const verification = provider.interiorVerification?.[kind];
                const state = verification?.status;
                const text = state === "approved" ? "Approved" : state === "uploaded" ? "Uploaded" : state === "missing" ? "Not uploaded" : "Unavailable";
                return (
                  <li key={kind} className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm font-semibold">
                    <span>{label}</span>
                    <span className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-3 py-1 text-xs ${state === "approved" ? "bg-[#d6f5e4] text-[#145233]" : "bg-[#f9eed4] text-[#664000]"}`}>{text}</span>
                      {verification?.approvedAt && (
                        <time dateTime={verification.approvedAt} className="text-xs font-normal text-[#506358]">
                          {approvalTimeFormat.format(new Date(verification.approvedAt))} IST
                        </time>
                      )}
                    </span>
                  </li>
                );
              })}
            </ul>
          </section>}
          {showingOverview && <section id="portfolio" className={`${section} xl:col-span-2`}>
            <h2 className={heading}>Project portfolio</h2>
            <PortfolioImages items={portfolio} />
          </section>}
          {activeSection === "enquiries" && <section id="enquiries" className={section}>
            <h2 className={heading}>Enquiries</h2>
            <div className="grid place-items-center px-5 py-9 text-center">
              <Inbox size={34} aria-hidden="true" className="mb-3 text-[#18894d]" />
              <p className="font-bold">Enquiries are not available yet</p>
              <p className="mt-1 text-sm text-[#506358]">Homeowners will be able to contact you here once Propenu launches Interior Design enquiries.</p>
            </div>
          </section>}
        </div>
      </div>
    </main>
  );
}

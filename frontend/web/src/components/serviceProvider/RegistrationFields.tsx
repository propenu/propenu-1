import type { ReactNode } from "react";

export function RegistrationProgress({ title, step, totalSteps }: { title: string; step: number; totalSteps: number }) {
  return (
    <>
      <div className="flex items-center justify-between gap-3 text-[clamp(.625rem,.85vw,.9375rem)] font-bold uppercase tracking-[0.12em]">
        <span className="text-[#59676e]">{title}</span>
        <span className="shrink-0 text-[#0a8a3b]">Step {String(step).padStart(2, "0")} of {String(totalSteps).padStart(2, "0")}</span>
      </div>
      <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-[#dce7e3]">
        <div
          className="h-full rounded-full bg-[#118f41] transition-all duration-500"
          style={{ width: `${(step / totalSteps) * 100}%` }}
        />
      </div>
    </>
  );
}

export function Step({
  title,
  subtitle,
  children,
  compactHeading = false,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  compactHeading?: boolean;
}) {
  return (
    <div className="mt-3.5">
      <h2 className={`font-bold leading-tight tracking-tight ${compactHeading ? "text-[clamp(1.375rem,1.7vw,1.875rem)]" : "text-[clamp(1.625rem,2.05vw,2.35rem)]"}`}>{title}</h2>
      {subtitle && (
        <p className="mt-1.5 text-[clamp(.875rem,1.08vw,1.1875rem)] leading-relaxed text-[#52646c]">{subtitle}</p>
      )}
      <div className="mt-3.5 space-y-2.5">{children}</div>
    </div>
  );
}

export function ContactNote({
  status,
  note,
}: {
  status: "idle" | "otp" | "verified" | "taken";
  note: string;
}) {
  if (status === "verified") {
    return <p className="mt-1.5 text-sm text-[#1f8f4d]">Verified</p>;
  }
  if (status === "taken" || note) {
    return <p className="mt-1.5 text-sm text-[#b42318]">{note}</p>;
  }
  if (status === "otp") {
    return <p className="mt-1.5 text-sm text-[#7b8b82]">Enter the code sent to this number.</p>;
  }
  return null;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[clamp(.875rem,1.06vw,1.125rem)] font-semibold">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "min-w-0 w-full rounded-[11px] border border-[#c7d6d1] bg-[#fdfefd] px-4 py-2 text-[clamp(.875rem,1.06vw,1.125rem)] text-[#09271c] placeholder:text-[#596a72] outline-none transition focus:border-[#148f46] focus:ring-2 focus:ring-[#148f46]/20";

export const backClass =
  "inline-flex min-h-11 items-center gap-2.5 rounded-xl border border-[#c7d6d1] bg-[#fdfefd] px-[clamp(1rem,1.45vw,1.625rem)] py-[clamp(.625rem,.78vw,.875rem)] text-[clamp(.9375rem,1.1vw,1.25rem)] font-semibold hover:bg-[#eff8f3]";

export const nextClass =
  "inline-flex min-h-11 items-center gap-2.5 rounded-xl bg-[#12963e] px-[clamp(1rem,1.45vw,1.625rem)] py-[clamp(.625rem,.78vw,.875rem)] text-[clamp(.9375rem,1.1vw,1.25rem)] font-semibold text-white transition-colors hover:bg-[#087b32] disabled:opacity-60";

"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { State } from "country-state-city";
import RegistrationLayout from "./RegistrationLayout";
import { ContactNote, Field, RegistrationProgress, Step, backClass, inputClass, nextClass } from "./RegistrationFields";
import ServiceSelect from "./ServiceSelect";
import { companyMobileDigits, formatRegistrationPhone } from "./registrationPhone";
import { loadVerifiedProviderCompany, providerAuthFromAccount, providerLandingPath, writeServiceProviderAuth } from "@/utilies/serviceProviderAuth";

const API = process.env.NEXT_PUBLIC_API_URL;
const TOTAL_STEPS = 4;

const BUSINESS_SERVICES = {
  interior: {
    sessionKey: "propenu.interiorProviderRegistration",
    title: "Interior service registration",
    companyPlaceholder: "Studio or company name",
    emailPlaceholder: "hello@studio.com",
    addressPlaceholder: "Studio address, area",
    portfolioSubtitle: "Upload photos of completed interiors so clients can trust your work.",
  },
  construction: {
    sessionKey: "propenu.constructionProviderRegistration",
    title: "Construction Provider Registration",
    companyPlaceholder: "Construction company name",
    emailPlaceholder: "hello@company.com",
    addressPlaceholder: "Street, area",
    portfolioSubtitle: "Upload photos that show your completed construction or renovation work.",
  },
} as const;

type BusinessService = keyof typeof BUSINESS_SERVICES;

type FileMeta = { url: string; key?: string; name?: string };

type FormState = {
  companyName: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  city: string;
  pincode: string;
  yearEstablished: string;
  logoUrl: string;
  serviceLocation: string;
  portfolio: FileMeta[];
  panUrl: string;
  gstUrl: string;
  businessRegistrationUrl: string;
};

const emptyForm: FormState = {
  companyName: "",
  phone: "",
  email: "",
  address: "",
  state: "",
  city: "",
  pincode: "",
  yearEstablished: "",
  logoUrl: "",
  serviceLocation: "",
  portfolio: [],
  panUrl: "",
  gstUrl: "",
  businessRegistrationUrl: "",
};

const indianStates = State.getStatesOfCountry("IN")
  .map((item) => item.name)
  .sort((a, b) => a.localeCompare(b));

const digits = (value: string) => value.replace(/\D/g, "");

async function providerApi(path: string, options: RequestInit = {}, token?: string) {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  const response = await fetch(`${API}/api/users/service-providers${path}`, {
    ...options,
    headers,
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Something went wrong. Please try again.");
  }
  return data;
}

function Arrow({ direction = "right" }: { direction?: "left" | "right" }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" className="h-4 w-4" fill="none">
      <path
        d={
          direction === "left"
            ? "M16 10H5m4.5-4.5L5 10l4.5 4.5"
            : "M4 10h11m-4.5-4.5L15 10l-4.5 4.5"
        }
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function BusinessProviderRegistration({ service }: { service: BusinessService }) {
  const router = useRouter();
  const config = BUSINESS_SERVICES[service];
  const sessionKey = config.sessionKey;
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormState>(emptyForm);
  const [providerId, setProviderId] = useState("");
  const [token, setToken] = useState("");
  const [verifiedPhone, setVerifiedPhone] = useState("");
  const [phoneToken, setPhoneToken] = useState("");
  const [phoneOtp, setPhoneOtp] = useState("");
  const [phoneStatus, setPhoneStatus] = useState<"idle" | "otp" | "verified" | "taken">("idle");
  const [phoneNote, setPhoneNote] = useState("");
  const [emailNote, setEmailNote] = useState("");
  const [emailTaken, setEmailTaken] = useState(false);
  const phoneRequest = useRef("");
  const phoneVerifyLock = useRef(false);
  const emailRequest = useRef("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [portfolioFiles, setPortfolioFiles] = useState<File[]>([]);
  const [docFiles, setDocFiles] = useState<{
    pan: File | null;
    gst: File | null;
    business_registration: File | null;
  }>({ pan: null, gst: null, business_registration: null });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let loadingCompany = false;
    try {
      const saved = sessionStorage.getItem(sessionKey);
      if (!saved) {
        loadingCompany = true;
        void loadVerifiedProviderCompany(controller.signal)
          .then((company) => {
            if (!company || controller.signal.aborted) return;
            const { profile, provider, token: companyToken } = company;
            setForm({
              ...emptyForm,
              companyName: profile.fullName || "",
              phone: formatRegistrationPhone(provider.phone),
              email: profile.email || "",
              address: profile.address || "",
              state: profile.state || "",
              city: profile.city || "",
              pincode: profile.pincode || "",
            });
            setProviderId(provider._id);
            setToken(companyToken);
            setVerifiedPhone(provider.phone);
            setPhoneStatus("verified");
          })
          .catch(() => undefined)
          .finally(() => {
            if (!controller.signal.aborted) setReady(true);
          });
        return () => controller.abort();
      }
      const parsed = JSON.parse(saved);
      if (parsed.submitted || Number(parsed.step) > TOTAL_STEPS) {
        sessionStorage.removeItem(sessionKey);
        return;
      }
      if (parsed.form) setForm({ ...emptyForm, ...parsed.form });
      if (parsed.step) setStep(parsed.step);
      if (parsed.providerId) setProviderId(parsed.providerId);
      if (parsed.token) setToken(parsed.token);
      if (parsed.verifiedPhone) setVerifiedPhone(parsed.verifiedPhone);
      if (parsed.phoneToken) setPhoneToken(parsed.phoneToken);
      if (parsed.phoneStatus) setPhoneStatus(parsed.phoneStatus);
      if (parsed.form?.logoUrl) setLogoPreview(parsed.form.logoUrl);
    } catch {
      sessionStorage.removeItem(sessionKey);
    } finally {
      if (!loadingCompany) setReady(true);
    }
  }, [sessionKey]);

  useEffect(() => {
    if (!ready || submitted) return;
    sessionStorage.setItem(
      sessionKey,
      JSON.stringify({
        form,
        step,
        providerId,
        token,
        verifiedPhone,
        phoneToken,
        phoneStatus,
      }),
    );
  }, [form, step, providerId, token, verifiedPhone, phoneToken, phoneStatus, ready, sessionKey, submitted]);

  const set = (key: keyof FormState, value: string) => {
    setForm((current) => ({ ...current, [key]: value }));
    setError("");
  };

  const localPhone = companyMobileDigits(form.phone);
  const phoneChanged = localPhone !== digits(verifiedPhone).slice(-10);

  useEffect(() => {
    if (!ready) return;
    if (!/^[6-9]\d{9}$/.test(localPhone)) {
      phoneRequest.current = "";
      setPhoneStatus("idle");
      setPhoneNote("");
      setPhoneOtp("");
      return;
    }
    if ((phoneToken || token) && digits(verifiedPhone).slice(-10) === localPhone) {
      setPhoneStatus("verified");
      setPhoneNote("");
      return;
    }
    if (phoneRequest.current === localPhone) return;
    phoneRequest.current = localPhone;
    setPhoneOtp("");
    setPhoneNote("");
    setPhoneToken("");
    setPhoneStatus("idle");
    let cancelled = false;
    providerApi("/otp/request", {
      method: "POST",
      body: JSON.stringify({ channel: "phone", phone: `+91${localPhone}` }),
    })
      .then(() => {
        if (!cancelled) setPhoneStatus("otp");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : "Unable to send OTP";
        if (/already registered/i.test(message)) {
          setPhoneStatus("taken");
          setPhoneNote(message);
        } else {
          phoneRequest.current = "";
          setPhoneNote(message);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [ready, localPhone, phoneToken, verifiedPhone, token]);

  useEffect(() => {
    if (phoneStatus !== "otp" || phoneOtp.length !== 4 || phoneVerifyLock.current) return;
    phoneVerifyLock.current = true;
    providerApi("/otp/verify", {
      method: "POST",
      body: JSON.stringify({ channel: "phone", phone: `+91${localPhone}`, otp: phoneOtp }),
    })
      .then((data) => {
        setPhoneToken(data.phoneToken);
        setVerifiedPhone(data.phone || `+91${localPhone}`);
        setPhoneStatus("verified");
        setPhoneNote("");
      })
      .catch((err: unknown) => {
        setPhoneNote(err instanceof Error ? err.message : "That OTP is incorrect");
      })
      .finally(() => {
        phoneVerifyLock.current = false;
      });
  }, [phoneOtp, phoneStatus, localPhone]);

  const emailValue = form.email.trim().toLowerCase();

  useEffect(() => {
    if (!ready) return;
    if (!/^\S+@\S+\.\S+$/.test(emailValue)) {
      emailRequest.current = "";
      setEmailTaken(false);
      setEmailNote("");
      return;
    }
    const key = `${emailValue}|${localPhone}`;
    if (emailRequest.current === key) return;
    setEmailTaken(false);
    setEmailNote("");
    const handle = window.setTimeout(() => {
      emailRequest.current = key;
      providerApi("/email/check", {
        method: "POST",
        body: JSON.stringify({
          email: emailValue,
          phone: localPhone.length === 10 ? `+91${localPhone}` : "",
        }),
      })
        .then(() => {
          if (emailRequest.current !== key) return;
          setEmailTaken(false);
          setEmailNote("");
        })
        .catch((err: unknown) => {
          if (emailRequest.current !== key) return;
          const message = err instanceof Error ? err.message : "Unable to check this email";
          if (/already registered/i.test(message)) {
            setEmailTaken(true);
            setEmailNote(message);
          } else {
            emailRequest.current = "";
            setEmailNote(message);
          }
        });
    }, 450);
    return () => window.clearTimeout(handle);
  }, [ready, emailValue, localPhone]);

  const profilePayload = () => ({
    companyName: form.companyName.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
    state: form.state,
    city: form.city.trim(),
    pincode: digits(form.pincode),
  });

  const uploadAsset = async (file: File, kind: string) => {
    const body = new FormData();
    body.set("file", file);
    body.set("service", service);
    body.set("kind", kind);
    return providerApi(`/${providerId}/assets`, { method: "POST", body }, token);
  };

  const validate = (current: number) => {
    if (current === 1) {
      if (form.companyName.trim().length < 3) return "Enter the business / company name";
      if (!/^[6-9]\d{9}$/.test(localPhone)) return "Enter a valid company mobile number";
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Enter a valid email address";
      if (form.address.trim().length < 5) return "Enter the company address";
      if (!form.state) return "Select the state";
      if (form.city.trim().length < 2) return "Enter the city";
      if (digits(form.pincode).length !== 6) return "Enter a 6-digit PIN code";
      const year = Number(digits(form.yearEstablished).slice(0, 4));
      const now = new Date().getFullYear();
      if (!year || year < 1900 || year > now) return "Enter a valid year of establishment";
    }
    if (current === 2) {
      if (!logoFile && !form.logoUrl && !logoPreview) return "Add the company logo";
      if (form.serviceLocation.trim().length < 3) return "Enter the service location";
    }
    if (current === 3) {
      if (!portfolioFiles.length && !form.portfolio.length) {
        return "Add at least one project portfolio image";
      }
    }
    if (current === 4) {
      if (!docFiles.pan && !form.panUrl) return "Upload the PAN document";
      if (!docFiles.gst && !form.gstUrl) return "Upload the GST document";
      if (!docFiles.business_registration && !form.businessRegistrationUrl) {
        return "Upload the business registration document";
      }
    }
    return "";
  };

  const continueStep = async () => {
    const problem = validate(step);
    if (problem) {
      setError(problem);
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (step === 1) {
        if (phoneStatus === "taken") {
          setError(phoneNote || "This phone number is already registered. Enter a new phone number.");
          return;
        }
        if (emailTaken) {
          setError(emailNote || "This email is already registered. Enter a new email address.");
          return;
        }
        if (phoneStatus !== "verified") {
          setError("Verify the phone number");
          return;
        }
        const sameVerifiedPhone = Boolean(token && providerId && !phoneChanged);
        let nextId = providerId;
        let nextToken = token;
        if (!sameVerifiedPhone) {
          const verified = await providerApi("/otp/confirm", {
            method: "POST",
            body: JSON.stringify({ phoneToken, ...profilePayload() }),
          });
          nextId = verified.provider._id;
          nextToken = verified.token;
          setProviderId(nextId);
          setToken(nextToken);
          setVerifiedPhone(verified.provider.phone);
        }
        await providerApi(
          `/${nextId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              service,
              currentStep: 2,
              profile: profilePayload(),
              details: {
                companyName: form.companyName.trim(),
                yearEstablished: digits(form.yearEstablished).slice(0, 4),
              },
            }),
          },
          nextToken,
        );
        setStep(2);
        return;
      }

      if (step === 2) {
        await providerApi(
          `/${providerId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              service,
              currentStep: 3,
              details: {
                companyName: form.companyName.trim(),
                yearEstablished: digits(form.yearEstablished).slice(0, 4),
                serviceLocation: form.serviceLocation.trim(),
              },
            }),
          },
          token,
        );
        if (logoFile) {
          const uploaded = await uploadAsset(logoFile, "logo");
          setForm((current) => ({ ...current, logoUrl: uploaded.file?.url || current.logoUrl }));
          setLogoFile(null);
        }
        setStep(3);
        return;
      }

      if (step === 3) {
        for (const file of portfolioFiles) {
          const uploaded = await uploadAsset(file, "portfolio");
          if (uploaded.file?.url) {
            setForm((current) => ({ ...current, portfolio: [...current.portfolio, uploaded.file] }));
          }
          setPortfolioFiles((current) => current.filter((pending) => pending !== file));
        }
        await providerApi(
          `/${providerId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              service,
              currentStep: 4,
              details: {
                companyName: form.companyName.trim(),
                yearEstablished: digits(form.yearEstablished).slice(0, 4),
                serviceLocation: form.serviceLocation.trim(),
              },
            }),
          },
          token,
        );
        setStep(4);
        return;
      }

      if (step === 4) {
        if (docFiles.pan) {
          const uploaded = await uploadAsset(docFiles.pan, "pan");
          setForm((current) => ({ ...current, panUrl: uploaded.file?.url || current.panUrl }));
          setDocFiles((current) => ({ ...current, pan: null }));
        }
        if (docFiles.gst) {
          const uploaded = await uploadAsset(docFiles.gst, "gst");
          setForm((current) => ({ ...current, gstUrl: uploaded.file?.url || current.gstUrl }));
          setDocFiles((current) => ({ ...current, gst: null }));
        }
        if (docFiles.business_registration) {
          const uploaded = await uploadAsset(docFiles.business_registration, "business_registration");
          setForm((current) => ({
            ...current,
            businessRegistrationUrl:
              uploaded.file?.url || current.businessRegistrationUrl,
          }));
          setDocFiles((current) => ({ ...current, business_registration: null }));
        }
        await providerApi(
          `/${providerId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              service,
              currentStep: 5,
              details: {
                companyName: form.companyName.trim(),
                yearEstablished: digits(form.yearEstablished).slice(0, 4),
                serviceLocation: form.serviceLocation.trim(),
              },
            }),
          },
          token,
        );
        const submittedApplication = await providerApi(
          `/${providerId}/submit`,
          {
            method: "POST",
            body: JSON.stringify({ service }),
          },
          token,
        );
        sessionStorage.removeItem(sessionKey);
        if (service === "interior") {
          const provider = submittedApplication.provider;
          writeServiceProviderAuth(providerAuthFromAccount({
            token,
            providerId,
            phone: provider.phone,
            fullName: form.companyName.trim(),
          }, provider, service));
          router.push(providerLandingPath(service));
        } else {
          setSubmitted(true);
        }
        return;
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Unable to save this step");
    } finally {
      setSaving(false);
    }
  };

  const onLogo = (file: File | null) => {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo must be 2 MB or smaller");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setError("");
  };

  const onPortfolio = (files: FileList | null) => {
    if (!files?.length) return;
    const next = [...portfolioFiles];
    for (const file of Array.from(files)) {
      if (file.size > 5 * 1024 * 1024) {
        setError("Each portfolio file must be 5 MB or smaller");
        return;
      }
      next.push(file);
    }
    setPortfolioFiles(next);
    setError("");
  };

  const onDoc = (kind: "pan" | "gst" | "business_registration", file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError("Each document must be 5 MB or smaller");
      return;
    }
    setDocFiles((current) => ({ ...current, [kind]: file }));
    setError("");
  };

  return (
    <RegistrationLayout service={service}>
          {submitted ? (
            <div role="status">
              <h2 className="text-2xl font-semibold">Application submitted</h2>
              <p className="mt-2 text-[#52646c]">We received your construction provider application and verification documents.</p>
              <Link href="/service-provider" className={`${backClass} mt-5`}>
                <Arrow direction="left" /> Back to service providers
              </Link>
            </div>
          ) : (
          <>
          <RegistrationProgress title={config.title} step={step} totalSteps={TOTAL_STEPS} />

          {step === 1 && (
            <Step title="Tell us about your company." compactHeading>
              <Field label="Select service">
                <ServiceSelect service={service} className={inputClass} disabled={saving} />
              </Field>
              <Field label="Business / company name">
                <input
                  value={form.companyName}
                  onChange={(event) => set("companyName", event.target.value)}
                  className={inputClass}
                  autoComplete="section-company organization"
                  placeholder={config.companyPlaceholder}
                />
              </Field>
              <div className="grid gap-x-[clamp(1rem,1.8vw,2rem)] gap-y-2.5 sm:grid-cols-2">
                <Field label="Company mobile number">
                  <input
                    value={form.phone}
                    onChange={(event) => set("phone", formatRegistrationPhone(event.target.value))}
                    className={inputClass}
                    inputMode="tel"
                    autoComplete="section-company tel"
                    placeholder="+91"
                  />
                  {phoneStatus === "otp" && (
                    <input
                      value={phoneOtp}
                      onChange={(event) => setPhoneOtp(digits(event.target.value).slice(0, 4))}
                      className={`${inputClass} mt-2`}
                      inputMode="numeric"
                      placeholder="Enter the OTP"
                      aria-label="Phone OTP"
                    />
                  )}
                  <ContactNote status={phoneStatus} note={phoneNote} />
                </Field>
                <Field label="Company email address">
                  <input
                    value={form.email}
                    onChange={(event) => set("email", event.target.value)}
                    className={inputClass}
                    autoComplete="section-company email"
                    placeholder={config.emailPlaceholder}
                  />
                  {emailNote ? <p className="mt-1.5 text-sm text-[#b42318]">{emailNote}</p> : null}
                </Field>
              </div>
              <div className="grid gap-x-[clamp(1rem,1.8vw,2rem)] gap-y-2.5 sm:grid-cols-2">
                <Field label="Company address">
                  <input
                    value={form.address}
                    onChange={(event) => set("address", event.target.value)}
                    className={inputClass}
                    autoComplete="section-company street-address"
                    placeholder={config.addressPlaceholder}
                  />
                </Field>
                <Field label="Year of establishment">
                  <input
                    value={form.yearEstablished}
                    onChange={(event) => set("yearEstablished", digits(event.target.value).slice(0, 4))}
                    className={inputClass}
                    inputMode="numeric"
                    placeholder="2018"
                  />
                </Field>
              </div>
              <div className="grid gap-x-[clamp(1rem,1.8vw,2rem)] gap-y-2.5 sm:grid-cols-3">
                <Field label="State">
                  <StateSelect value={form.state} onChange={(value) => set("state", value)} />
                </Field>
                <Field label="City">
                  <input
                    value={form.city}
                    onChange={(event) => set("city", event.target.value)}
                    className={inputClass}
                    placeholder="City"
                  />
                </Field>
                <Field label="PIN code">
                  <input
                    value={form.pincode}
                    onChange={(event) => set("pincode", digits(event.target.value).slice(0, 6))}
                    className={inputClass}
                    inputMode="numeric"
                    placeholder="500001"
                  />
                </Field>
              </div>
            </Step>
          )}

          {step === 2 && (
            <Step
              title="Brand and where you work."
              subtitle="Logo and service locations help clients recognise and find you."
            >
              <label
                className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#cfe0d4] bg-[#f7fbf8] px-4 py-5 text-center"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  onLogo(event.dataTransfer.files?.[0] || null);
                }}
              >
                <span className="text-sm font-semibold text-[#143326]">Company logo</span>
                <span className="mt-1 text-xs text-[#7b8b82]">
                  {logoFile?.name ||
                    (logoPreview ? "Logo selected" : "PNG, JPG or SVG · Up to 2 MB")}
                </span>
                {logoPreview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={logoPreview} alt="" className="mt-3 h-16 w-16 rounded-lg object-contain" />
                ) : null}
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,image/webp"
                  className="sr-only"
                  onChange={(event) => onLogo(event.target.files?.[0] || null)}
                />
              </label>
              <Field label="Service location">
                <input
                  value={form.serviceLocation}
                  onChange={(event) => set("serviceLocation", event.target.value)}
                  className={inputClass}
                  placeholder="Cities or areas you serve"
                />
              </Field>
            </Step>
          )}

          {step === 3 && (
            <Step
              title="Show your project portfolio."
              subtitle={config.portfolioSubtitle}
            >
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#cfe0d4] bg-[#f7fbf8] px-4 py-5 text-center">
                <span className="text-sm font-semibold text-[#143326]">Project portfolio</span>
                <span className="mt-1 text-xs text-[#7b8b82]">
                  Add one or more images · PNG, JPG or WEBP · Up to 5 MB each
                </span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(event) => onPortfolio(event.target.files)}
                />
              </label>
              {(portfolioFiles.length > 0 || form.portfolio.length > 0) && (
                <ul className="space-y-1 text-sm text-[#3e5348]">
                  {form.portfolio.map((item) => (
                    <li key={item.url}>Uploaded · {item.name || "portfolio image"}</li>
                  ))}
                  {portfolioFiles.map((file) => (
                    <li key={`${file.name}-${file.size}`}>Ready · {file.name}</li>
                  ))}
                </ul>
              )}
            </Step>
          )}

          {step === 4 && (
            <Step
              title="Verification documents."
              subtitle="PAN, GST and business registration help us verify your company."
            >
              <DocField
                label="PAN"
                file={docFiles.pan}
                existing={form.panUrl}
                onChange={(file) => onDoc("pan", file)}
              />
              <DocField
                label="GST"
                file={docFiles.gst}
                existing={form.gstUrl}
                onChange={(file) => onDoc("gst", file)}
              />
              <DocField
                label="Business registration"
                file={docFiles.business_registration}
                existing={form.businessRegistrationUrl}
                onChange={(file) => onDoc("business_registration", file)}
              />
            </Step>
          )}

          {error ? <p className="mt-4 text-sm font-medium text-[#b42318]">{error}</p> : null}

          <div className="mt-3.5 flex items-center justify-between gap-3">
            {step === 1 ? (
              <Link href="/service-provider" className={backClass}>
                <Arrow direction="left" /> Back
              </Link>
            ) : (
              <button
                type="button"
                className={backClass}
                onClick={() => {
                  setError("");
                  setStep((current) => Math.max(1, current - 1));
                }}
              >
                <Arrow direction="left" /> Back
              </button>
            )}
            <button type="button" onClick={continueStep} disabled={saving} className={nextClass}>
              {saving ? "Saving…" : step === 4 ? "Submit" : "Continue"}
              {!saving && <Arrow />}
            </button>
          </div>
          </>
          )}
    </RegistrationLayout>
  );
}

function StateSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>
      <option value="">Select state</option>
      {indianStates.map((name) => (
        <option key={name} value={name}>
          {name}
        </option>
      ))}
    </select>
  );
}

function DocField({
  label,
  file,
  existing,
  onChange,
}: {
  label: string;
  file: File | null;
  existing: string;
  onChange: (file: File | null) => void;
}) {
  return (
    <label className="flex cursor-pointer flex-col rounded-2xl border border-dashed border-[#cfe0d4] bg-[#f7fbf8] px-4 py-4">
      <span className="text-sm font-semibold text-[#143326]">{label}</span>
      <span className="mt-1 text-xs text-[#7b8b82]">
        {file?.name || (existing ? "Document uploaded" : "PNG, JPG or PDF · Up to 5 MB")}
      </span>
      <input
        type="file"
        accept="image/png,image/jpeg,image/webp,application/pdf"
        className="sr-only"
        onChange={(event) => onChange(event.target.files?.[0] || null)}
      />
    </label>
  );
}

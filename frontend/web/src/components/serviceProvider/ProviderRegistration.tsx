"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { State } from "country-state-city";
import RegistrationLayout from "./RegistrationLayout";
import { ContactNote, Field, RegistrationProgress, Step, backClass, inputClass, nextClass } from "./RegistrationFields";
import ServiceSelect from "./ServiceSelect";
import { companyMobileDigits, formatRegistrationPhone } from "./registrationPhone";
import { loadVerifiedProviderCompany } from "@/utilies/serviceProviderAuth";

const API = process.env.NEXT_PUBLIC_API_URL;
const SESSION_KEY = "propenu.serviceProviderRegistration";
const TOTAL_STEPS = 4;

const BANK_TYPES = [
  "Public Sector Bank",
  "Private Sector Bank",
  "Small Finance Bank",
  "Regional Rural Bank",
  "Cooperative Bank",
  "Other RBI-regulated bank category",
];

type FormState = {
  fullName: string;
  phone: string;
  email: string;
  address: string;
  state: string;
  city: string;
  pincode: string;
  bankType: string;
  bankWebsite: string;
  logoUrl: string;
  representativeName: string;
  designation: string;
  representativeEmail: string;
  representativePhone: string;
  minAmount: string;
  maxAmount: string;
  minRate: string;
  maxRate: string;
  tenure: string;
  processingFee: string;
};

const emptyForm: FormState = {
  fullName: "",
  phone: "",
  email: "",
  address: "",
  state: "",
  city: "",
  pincode: "",
  bankType: "",
  bankWebsite: "",
  logoUrl: "",
  representativeName: "",
  designation: "",
  representativeEmail: "",
  representativePhone: "",
  minAmount: "",
  maxAmount: "",
  minRate: "",
  maxRate: "",
  tenure: "Up to 30 years",
  processingFee: "0.50% of loan amount + applicable taxes",
};

const indianStates = State.getStatesOfCountry("IN")
  .map((item) => item.name)
  .sort((a, b) => a.localeCompare(b));

const digits = (value: string) => value.replace(/\D/g, "");

const prettyInr = (value: string) => {
  const amount = digits(value);
  if (!amount) return "";
  return Number(amount).toLocaleString("en-IN");
};

const prettyRate = (value: string) => {
  const cleaned = value.replace(/[^\d.]/g, "");
  const [whole, fraction] = cleaned.split(".");
  const head = (whole || "").slice(0, 2);
  if (fraction == null) return head;
  return `${head}.${fraction.slice(0, 2)}`;
};

async function providerApi(
  path: string,
  options: RequestInit = {},
  token?: string,
) {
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
        d={direction === "left" ? "M16 10H5m4.5-4.5L5 10l4.5 4.5" : "M4 10h11m-4.5-4.5L15 10l-4.5 4.5"}
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function ProviderRegistration() {
  const router = useRouter();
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
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let leave = false;
    let loadingCompany = false;
    try {
      const saved = sessionStorage.getItem(SESSION_KEY);
      if (!saved) {
        loadingCompany = true;
        void loadVerifiedProviderCompany(controller.signal)
          .then((company) => {
            if (!company || controller.signal.aborted) return;
            const { profile, provider, token: companyToken } = company;
            setForm({ ...emptyForm, ...profile, phone: formatRegistrationPhone(provider.phone) });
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
        leave = true;
        sessionStorage.removeItem(SESSION_KEY);
        window.location.replace("/home-loans");
        return;
      }
      if (parsed.form) {
        const { bankName, bankAddress, bankState, bankCity, bankPincode, ...draft } = parsed.form;
        setForm({
          ...emptyForm,
          ...draft,
          fullName: bankName || draft.fullName || "",
          address: bankAddress || draft.address || "",
          state: bankState || draft.state || "",
          city: bankCity || draft.city || "",
          pincode: bankPincode || draft.pincode || "",
          processingFee: String(parsed.form.processingFee || "").trim() || emptyForm.processingFee,
          tenure: String(parsed.form.tenure || "").trim() || emptyForm.tenure,
        });
      }
      if (parsed.step) setStep(parsed.step);
      if (parsed.providerId) setProviderId(parsed.providerId);
      if (parsed.token) setToken(parsed.token);
      if (parsed.verifiedPhone) setVerifiedPhone(parsed.verifiedPhone);
      if (parsed.phoneToken) setPhoneToken(parsed.phoneToken);
      if (parsed.phoneStatus) setPhoneStatus(parsed.phoneStatus);
      if (parsed.form?.logoUrl) setLogoPreview(parsed.form.logoUrl);
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    } finally {
      if (!leave && !loadingCompany) setReady(true);
    }
  }, []);

  useEffect(() => {
    if (!ready) return;
    const { logoUrl, ...rest } = form;
    sessionStorage.setItem(
      SESSION_KEY,
      JSON.stringify({
        form: { ...rest, logoUrl },
        step,
        providerId,
        token,
        verifiedPhone,
        phoneToken,
        phoneStatus,
      }),
    );
  }, [form, step, providerId, token, verifiedPhone, phoneToken, phoneStatus, ready]);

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

  const validate = (current: number): string => {
    if (current === 1) {
      if (form.fullName.trim().length < 3) return "Enter the bank or company name";
      if (!/^[6-9]\d{9}$/.test(localPhone)) return "Enter a valid company mobile number";
      if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) return "Enter a valid email address";
      if (form.address.trim().length < 5) return "Enter the company address";
      if (!form.state) return "Select the state";
      if (form.city.trim().length < 2) return "Enter the city";
      if (digits(form.pincode).length !== 6) return "Enter a 6-digit PIN code";
    }
    if (current === 2) {
      if (validate(1)) return "Complete the company details in Step 1";
      if (!form.bankType) return "Select a bank type";
      if (form.bankWebsite.trim() && !/^https?:\/\/\S+$/i.test(form.bankWebsite.trim())) {
        return "Bank website must start with http:// or https://";
      }
    }
    if (current === 3) {
      if (form.representativeName.trim().length < 3) return "Enter the representative name";
      if (form.designation.trim().length < 2) return "Enter the designation";
      if (!/^\S+@\S+\.\S+$/.test(form.representativeEmail.trim())) {
        return "Enter the official email address";
      }
      if (!/^[6-9]\d{9}$/.test(companyMobileDigits(form.representativePhone))) {
        return "Enter a valid representative mobile number";
      }
    }
    if (current === 4) {
      const min = Number(digits(form.minAmount));
      const max = Number(digits(form.maxAmount));
      const minRate = Number(form.minRate);
      const maxRate = Number(form.maxRate);
      if (!min) return "Enter the minimum loan amount";
      if (!max || max < min) return "Maximum loan amount must be at least the minimum";
      if (!form.minRate || minRate < 0 || minRate > 100) return "Enter the minimum interest rate";
      if (!form.maxRate || maxRate < minRate || maxRate > 100) {
        return "Maximum interest rate must be at least the minimum";
      }
    }
    return "";
  };

  const profilePayload = () => ({
    companyName: form.fullName.trim(),
    email: form.email.trim(),
    address: form.address.trim(),
    state: form.state,
    city: form.city.trim(),
    pincode: digits(form.pincode),
  });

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
              service: "home_loan",
              currentStep: 2,
              profile: profilePayload(),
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
              service: "home_loan",
              currentStep: 3,
              profile: profilePayload(),
              bank: {
                name: form.fullName.trim(),
                type: form.bankType,
                website: form.bankWebsite.trim(),
                address: form.address.trim(),
                state: form.state,
                city: form.city.trim(),
                pincode: digits(form.pincode),
              },
            }),
          },
          token,
        );
        if (logoFile) {
          const body = new FormData();
          body.set("logo", logoFile);
          const uploaded = await providerApi(
            `/${providerId}/logo`,
            { method: "POST", body },
            token,
          );
          setForm((current) => ({ ...current, logoUrl: uploaded.logo?.url || current.logoUrl }));
          setLogoFile(null);
        }
        setStep(3);
        return;
      }

      if (step === 3) {
        await providerApi(
          `/${providerId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              service: "home_loan",
              currentStep: 4,
              representative: {
                name: form.representativeName.trim(),
                designation: form.designation.trim(),
                email: form.representativeEmail.trim(),
                phone: form.representativePhone,
              },
            }),
          },
          token,
        );
        setStep(4);
        return;
      }

      if (step === 4) {
        await providerApi(
          `/${providerId}`,
          {
            method: "PATCH",
            body: JSON.stringify({
              service: "home_loan",
              currentStep: 5,
              loanProduct: {
                minAmount: digits(form.minAmount),
                maxAmount: digits(form.maxAmount),
                minInterestRate: form.minRate,
                maxInterestRate: form.maxRate,
                tenure: form.tenure.trim() || "Up to 30 years",
                processingFee: form.processingFee.trim() || "0.50% of loan amount + applicable taxes",
              },
            }),
          },
          token,
        );
        await providerApi(
          `/${providerId}/submit`,
          {
            method: "POST",
            body: JSON.stringify({ service: "home_loan" }),
          },
          token,
        );
        sessionStorage.removeItem(SESSION_KEY);
        router.push("/home-loans");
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
    const allowed = ["image/png", "image/jpeg", "image/svg+xml", "image/webp"];
    if (!allowed.includes(file.type) && !/\.(png|jpe?g|svg|webp)$/i.test(file.name)) {
      setError("Choose a PNG, JPG, or SVG up to 2 MB");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("Logo must be 2 MB or smaller");
      return;
    }
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setError("");
  };

  return (
    <RegistrationLayout service="home-loan">
          <RegistrationProgress title="Service provider registration" step={step} totalSteps={TOTAL_STEPS} />

          <>
              {step === 1 && (
                <Step
                  title="Tell us about your company."
                  compactHeading
                >
                  <Field label="Select service">
                    <ServiceSelect service="home_loan" className={inputClass} disabled={saving} />
                  </Field>
                  <Field label="Bank or company name">
                    <input value={form.fullName} onChange={(event) => set("fullName", event.target.value)} className={inputClass} autoComplete="section-company organization" placeholder="Bank or company name" />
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
                      <input value={form.email} onChange={(event) => set("email", event.target.value)} className={inputClass} autoComplete="section-company email" placeholder="hello@company.com" />
                      {emailNote ? <p className="mt-1.5 text-sm text-[#b42318]">{emailNote}</p> : null}
                    </Field>
                  </div>
                  <Field label="Company address">
                    <input value={form.address} onChange={(event) => set("address", event.target.value)} className={inputClass} autoComplete="section-company street-address" placeholder="Street, area" />
                  </Field>
                  <div className="grid gap-x-[clamp(1rem,1.8vw,2rem)] gap-y-2.5 sm:grid-cols-3">
                    <Field label="State">
                      <StateSelect value={form.state} onChange={(value) => set("state", value)} />
                    </Field>
                    <Field label="City">
                      <input value={form.city} onChange={(event) => set("city", event.target.value)} className={inputClass} placeholder="City" />
                    </Field>
                    <Field label="PIN code">
                      <input value={form.pincode} onChange={(event) => set("pincode", digits(event.target.value).slice(0, 6))} className={inputClass} inputMode="numeric" placeholder="500001" />
                    </Field>
                  </div>
                </Step>
              )}

              {step === 2 && (
                <Step
                  title="Tell us about your bank."
                  subtitle="Help homebuyers get to know the institution behind the offer."
                >
                  <Field label="Select service">
                    <ServiceSelect service="home_loan" className={inputClass} disabled={saving} />
                  </Field>
                  <h3 className="text-base font-semibold text-[#143326]">Bank information</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Bank type">
                      <select value={form.bankType} onChange={(event) => set("bankType", event.target.value)} className={inputClass}>
                        <option value="">Select bank type</option>
                        {BANK_TYPES.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Bank website">
                      <input value={form.bankWebsite} onChange={(event) => set("bankWebsite", event.target.value)} className={inputClass} placeholder="https://" />
                    </Field>
                  </div>
                  <label
                    className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-[#cfe0d4] bg-[#f7fbf8] px-4 py-5 text-center"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      onLogo(event.dataTransfer.files?.[0] || null);
                    }}
                  >
                    <span className="text-sm font-semibold text-[#143326]">Bank logo</span>
                    <span className="mt-1 text-xs text-[#7b8b82]">
                      {logoFile?.name || "Choose a file or drag it here · PNG, JPG or SVG · Up to 2 MB"}
                    </span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/svg+xml,image/webp"
                      className="sr-only"
                      onChange={(event) => onLogo(event.target.files?.[0] || null)}
                    />
                  </label>
                </Step>
              )}

              {step === 3 && (
                <Step
                  title="Who can customers connect with?"
                  subtitle="Introduce the person who’ll guide homebuyers along the way."
                >
                  <h3 className="text-base font-semibold text-[#143326]">Representative details</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Representative name">
                      <input value={form.representativeName} onChange={(event) => set("representativeName", event.target.value)} className={inputClass} />
                    </Field>
                    <Field label="Designation">
                      <input value={form.designation} onChange={(event) => set("designation", event.target.value)} className={inputClass} />
                    </Field>
                  </div>
                  <Field label="Official email address">
                    <input value={form.representativeEmail} onChange={(event) => set("representativeEmail", event.target.value)} className={inputClass} />
                  </Field>
                  <Field label="Mobile number">
                    <input value={form.representativePhone} onChange={(event) => set("representativePhone", formatRegistrationPhone(event.target.value))} className={inputClass} inputMode="tel" />
                  </Field>
                  <Note
                    title="A real person makes all the difference."
                    body="Use a work email so we can verify the representative’s connection to your bank."
                  />
                </Step>
              )}

              {step === 4 && (
                <Step
                  title="What does your home loan offer?"
                  subtitle="Clear, transparent details help people make confident decisions."
                >
                  <h3 className="text-base font-semibold text-[#143326]">Loan products details</h3>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <MoneyField label="Minimum loan amount" value={form.minAmount} onChange={(value) => set("minAmount", value)} />
                    <MoneyField label="Maximum loan amount" value={form.maxAmount} onChange={(value) => set("maxAmount", value)} />
                    <RateField label="Minimum interest rate (per annum)" value={form.minRate} onChange={(value) => set("minRate", value)} />
                    <RateField label="Maximum interest rate (per annum)" value={form.maxRate} onChange={(value) => set("maxRate", value)} />
                    <Field label="Loan tenure">
                      <input value={form.tenure} onChange={(event) => set("tenure", event.target.value)} className={inputClass} placeholder="Up to 30 years" />
                    </Field>
                    <Field label="Processing fee">
                      <input value={form.processingFee} onChange={(event) => set("processingFee", event.target.value)} className={inputClass} placeholder="0.50% of loan amount + applicable taxes" />
                    </Field>
                  </div>
                  <Note
                    title="Clarity builds confidence."
                    body="Share your current range. Final rates and eligibility will depend on the bank’s assessment and applicable terms."
                  />
                </Step>
              )}

              {error && <p className="mt-4 text-sm font-medium text-[#b42318]">{error}</p>}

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
                  {saving ? "Saving…" : "Continue"}
                  {!saving && <Arrow />}
                </button>
              </div>
            </>
    </RegistrationLayout>
  );
}

function StateSelect({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <select value={value} onChange={(event) => onChange(event.target.value)} className={inputClass}>
      <option value="">Select state</option>
      {indianStates.map((name) => (
        <option key={name} value={name}>{name}</option>
      ))}
    </select>
  );
}

function MoneyField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <span className="flex items-center rounded-lg border border-[#dbe6df] bg-white focus-within:border-[#27AE60]">
        <span className="pl-3 text-sm text-[#6d7d74]">₹</span>
        <input
          value={prettyInr(value)}
          onChange={(event) => onChange(digits(event.target.value).slice(0, 12))}
          className="w-full bg-transparent px-2 py-2.5 text-sm outline-none"
          inputMode="numeric"
        />
      </span>
    </Field>
  );
}

function RateField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field label={label}>
      <span className="flex items-center rounded-lg border border-[#dbe6df] bg-white focus-within:border-[#27AE60]">
        <input
          value={value}
          onChange={(event) => onChange(prettyRate(event.target.value))}
          className="w-full bg-transparent px-3 py-2.5 text-sm outline-none"
          inputMode="decimal"
        />
        <span className="pr-3 text-sm text-[#6d7d74]">%</span>
      </span>
    </Field>
  );
}

function Note({ title, body }: { title: string; body: string }) {
  return (
    <div className="rounded-2xl bg-[#eef8f1] px-4 py-3 text-sm leading-5 text-[#3e5348]">
      <p className="font-semibold text-[#143326]">{title}</p>
      <p className="mt-0.5">{body}</p>
    </div>
  );
}

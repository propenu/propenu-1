"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import PhoneInput from "react-phone-number-input";
import { LuPencilLine } from "react-icons/lu";
import { MdClose, MdOutlineWhatsapp } from "react-icons/md";
import { useBodyScrollLock } from "@/hooks/useBodyScrollLock";
import { providerAuthFromAccount, providerLandingPath, readServiceProviderAuth, writeServiceProviderAuth } from "@/utilies/serviceProviderAuth";
import "react-phone-number-input/style.css";

const API = process.env.NEXT_PUBLIC_API_URL;
const OTP_LENGTH = 4;
const RESEND_OTP_SECONDS = 30;
const INDIA_COUNTRY_CODE = "+91";
const INDIA_PHONE_INPUT_MAX_LENGTH = 15;

type Props = {
  open: boolean;
  onClose: () => void;
};

const digits = (value: string) => value.replace(/\D/g, "");

const normalizeIndianPhone = (value?: string) => {
  if (!value) return INDIA_COUNTRY_CODE;
  const digitsOnly = value.replace(/\D/g, "");
  const nationalNumber = digitsOnly.startsWith("91")
    ? digitsOnly.slice(2)
    : digitsOnly;
  if (!nationalNumber) return INDIA_COUNTRY_CODE;
  return `${INDIA_COUNTRY_CODE}${nationalNumber.slice(0, 10)}`;
};

export default function ProviderLoginDialog({ open, onClose }: Props) {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "verify">("request");
  const [phone, setPhone] = useState(INDIA_COUNTRY_CODE);
  const [otpDigits, setOtpDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [loading, setLoading] = useState(false);
  const [resendCountdown, setResendCountdown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const inputsRef = useRef<(HTMLInputElement | null)[]>([]);
  const otp = otpDigits.join("");

  useBodyScrollLock(open);

  useEffect(() => {
    if (!open) return;
    setStep("request");
    setPhone(INDIA_COUNTRY_CODE);
    setOtpDigits(Array(OTP_LENGTH).fill(""));
    setResendCountdown(0);
    setError(null);
    setLoading(false);
  }, [open]);

  useEffect(() => {
    if (!open || step !== "verify" || resendCountdown <= 0) return undefined;
    const timer = window.setTimeout(() => {
      setResendCountdown((seconds) => Math.max(seconds - 1, 0));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [open, resendCountdown, step]);

  if (!open) return null;

  const resetForm = () => {
    setStep("request");
    setPhone(INDIA_COUNTRY_CODE);
    setOtpDigits(Array(OTP_LENGTH).fill(""));
    setResendCountdown(0);
    setError(null);
  };

  const handleClose = () => {
    resetForm();
    onClose();
  };

  const handleRequestOtp = async (isResend = false) => {
    if (isResend && resendCountdown > 0) return;
    const normalizedPhone = normalizeIndianPhone(phone);
    if (!/^\+91\d{10}$/.test(normalizedPhone)) {
      setError("Enter a valid 10-digit mobile number with +91.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/users/service-providers/login/otp/request`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Unable to send OTP");
      setPhone(normalizedPhone);
      setOtpDigits(Array(OTP_LENGTH).fill(""));
      setResendCountdown(RESEND_OTP_SECONDS);
      setStep("verify");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong while requesting OTP.");
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (manualOtp?: string | React.MouseEvent) => {
    const otpToSubmit = typeof manualOtp === "string" ? manualOtp : otp;
    const normalizedPhone = normalizeIndianPhone(phone);
    if (digits(otpToSubmit).length !== OTP_LENGTH) {
      setError(`OTP must be ${OTP_LENGTH} digits long.`);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API}/api/users/service-providers/login/otp/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalizedPhone, otp: digits(otpToSubmit) }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.message || "Unable to verify OTP");
      if (!data.token || !data.provider?._id) throw new Error("Unable to open your provider account");
      const previous = readServiceProviderAuth();
      const auth = providerAuthFromAccount({
        token: data.token,
        providerId: String(data.provider._id),
        phone: normalizedPhone,
        fullName: "",
      }, data.provider, previous?.providerId === String(data.provider._id) ? previous.activeService : undefined);
      writeServiceProviderAuth(auth);
      handleClose();
      router.push(providerLandingPath(auth.activeService));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to verify OTP");
    } finally {
      setLoading(false);
    }
  };

  const handleOtpChange = (value: string, index: number) => {
    const nextDigit = value.replace(/\D/g, "").slice(-1);
    const next = [...otpDigits];
    next[index] = nextDigit;
    setOtpDigits(next);
    setError(null);
    if (nextDigit && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
    const combined = next.join("");
    if (combined.length === OTP_LENGTH) {
      inputsRef.current[OTP_LENGTH - 1]?.blur();
      void handleVerifyOtp(combined);
    }
  };

  const handleOtpKeyDown = (event: React.KeyboardEvent<HTMLInputElement>, index: number) => {
    if (event.key === "Backspace" && !otpDigits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleOtpPaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    event.preventDefault();
    const paste = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!paste) return;
    const next = [...otpDigits];
    for (let i = 0; i < OTP_LENGTH; i += 1) next[i] = paste[i] ?? "";
    setOtpDigits(next);
    const combined = next.join("");
    if (combined.length === OTP_LENGTH) {
      inputsRef.current[OTP_LENGTH - 1]?.blur();
      void handleVerifyOtp(combined);
    } else {
      inputsRef.current[Math.min(paste.length - 1, OTP_LENGTH - 1)]?.focus();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 px-3 py-3 sm:px-4"
      role="dialog"
      aria-modal="true"
      aria-label={step === "request" ? "Login dialog" : "OTP verification dialog"}
    >
      <div className="absolute inset-0" onClick={handleClose} aria-hidden="true" />

      <div className="relative z-50 max-h-[calc(100vh-1rem)] w-full max-w-[440px] overflow-y-auto rounded-lg bg-[#f2fcf6] shadow-2xl sm:max-h-[calc(100vh-2rem)] sm:rounded-xl">
        <button
          type="button"
          onClick={handleClose}
          className="absolute right-4 top-4 cursor-pointer rounded-full p-1 text-[#8d908e] transition-colors hover:text-[#5e635f] sm:right-5 sm:top-5"
          aria-label="Close"
        >
          <MdClose size={22} />
        </button>

        <div className="p-4 pb-2 sm:p-6 sm:pb-3">
          <h2 className="pr-10 text-xl font-medium leading-none text-[#28b463] sm:text-2xl">
            {step === "request" ? "Welcome Back" : "Verify OTP"}
          </h2>
          <p className="mt-1.5 text-xs leading-5 text-[#7f8481] sm:mt-2 sm:text-sm">
            {step === "request"
              ? "Enter your details to access your account"
              : "Please enter the verification code sent to your phone"}
          </p>
        </div>

        <div className="rounded-t-[18px] bg-[#ffffff] px-4 py-4 shadow-[0_-6px_20px_rgba(0,0,0,0.1)] sm:rounded-2xl sm:px-6 sm:py-6">
          {step === "request" && (
            <div className="space-y-3 sm:space-y-4">
              <div>
                <label className="text-sm font-normal text-[#1e1e1e] sm:text-base">
                  Enter Whatsapp Number
                </label>
                <div className="mt-1.5 rounded-md bg-[#f2fcf6] px-3 py-0.5 sm:mt-2 sm:px-4">
                  <div className="phone-material flex items-center gap-3">
                    <PhoneInput
                      international
                      defaultCountry="IN"
                      countries={["IN"]}
                      withCountryCallingCode
                      limitMaxLength
                      countryCallingCodeEditable={false}
                      numberInputProps={{
                        maxLength: INDIA_PHONE_INPUT_MAX_LENGTH,
                        inputMode: "numeric",
                      }}
                      value={phone}
                      onChange={(value) => {
                        setPhone(value || INDIA_COUNTRY_CODE);
                        setError(null);
                      }}
                      placeholder="Enter your mobile number"
                      className="w-full"
                    />
                  </div>
                </div>
                {error ? <p className="mt-1 text-[11px] text-red-600 sm:text-xs">{error}</p> : null}
              </div>

              <button
                type="button"
                onClick={() => void handleRequestOtp()}
                disabled={loading}
                className="btn-primary w-full rounded-md py-2 text-sm font-semibold text-white shadow-lg transition-all sm:rounded-lg sm:py-2.5 sm:text-base"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Sending...
                  </span>
                ) : (
                  <span className="flex items-center justify-center gap-2">
                    <MdOutlineWhatsapp size={18} />
                    Get WhatsApp OTP
                  </span>
                )}
              </button>

              <div className="text-center">
                <p className="text-xs text-[#7f8481]">
                  New provider?{" "}
                  <Link
                    href="/service-provider/register"
                    onClick={handleClose}
                    className="cursor-pointer font-medium text-[#28b463] hover:underline"
                  >
                    Join as a provider
                  </Link>
                </p>
              </div>
            </div>
          )}

          {step === "verify" && (
            <div className="space-y-4 sm:space-y-5">
              <div>
                <label className="text-sm font-normal text-[#1e1e1e] sm:text-base">
                  WhatsApp Number
                </label>
                <div className="mt-1.5 rounded-md bg-[#f2fcf6] px-3 py-2.5 sm:mt-2 sm:px-4 sm:py-3">
                  <div className="flex items-center justify-between gap-3">
                    <p className="min-w-0 truncate text-base font-medium text-[#1f1f1f]">{phone}</p>
                    <button
                      type="button"
                      onClick={() => {
                        setStep("request");
                        setOtpDigits(Array(OTP_LENGTH).fill(""));
                      }}
                      className="flex shrink-0 items-center gap-1 text-xs font-medium text-[#28b463] hover:underline"
                    >
                      <LuPencilLine />
                      Edit
                    </button>
                  </div>
                </div>
              </div>

              <div>
                <p className="mb-2 text-sm font-normal text-[#1e1e1e] sm:text-base">
                  Enter WhatsApp OTP
                </p>
                <div className="flex gap-2.5 sm:gap-3" onPaste={handleOtpPaste}>
                  {otpDigits.map((digit, index) => (
                    <input
                      key={index}
                      ref={(el) => {
                        inputsRef.current[index] = el;
                      }}
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={1}
                      value={digit}
                      disabled={loading}
                      onChange={(event) => handleOtpChange(event.target.value, index)}
                      onKeyDown={(event) => handleOtpKeyDown(event, index)}
                      onPaste={index === 0 ? handleOtpPaste : undefined}
                      className="h-9 w-9 rounded-md border border-[#d8ded9] bg-white text-center text-base font-semibold text-[#1f1f1f] outline-none transition focus:border-[#28b463] focus:ring-2 focus:ring-[#cfead8] disabled:bg-[#f4f4f4] disabled:text-[#9aa39e] sm:h-10 sm:w-10 sm:text-lg"
                    />
                  ))}
                </div>
                {error ? <p className="mt-2 text-center text-xs text-red-600">{error}</p> : null}
                <div className="mt-3 text-center text-xs text-[#7f8481]">
                  {resendCountdown > 0 ? (
                    <p>Didn&apos;t get the OTP? Resend OTP in {resendCountdown}s</p>
                  ) : (
                    <button
                      type="button"
                      onClick={() => void handleRequestOtp(true)}
                      disabled={loading}
                      className="cursor-pointer font-medium text-[#28b463] hover:underline disabled:cursor-not-allowed disabled:text-[#9aa39e] disabled:no-underline"
                    >
                      Resend OTP
                    </button>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() => void handleVerifyOtp()}
                disabled={loading}
                className="btn-primary w-full rounded-md py-2 text-sm font-semibold text-white shadow-lg transition-all sm:rounded-lg sm:py-2.5 sm:text-base"
              >
                {loading ? (
                  <span className="flex items-center justify-center gap-2">
                    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                    </svg>
                    Verifying...
                  </span>
                ) : (
                  "Verify & Login"
                )}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

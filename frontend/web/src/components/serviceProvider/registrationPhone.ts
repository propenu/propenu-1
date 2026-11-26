export function companyMobileDigits(value: string) {
  const digits = value.replace(/\D/g, "");
  if (value.trimStart().startsWith("+91") || (digits.length === 12 && digits.startsWith("91"))) {
    return digits.slice(2);
  }
  return digits.length === 11 && digits.startsWith("0") ? digits.slice(1) : digits;
}

export function formatRegistrationPhone(value: string) {
  const local = companyMobileDigits(value).slice(0, 10);
  if (!local) return "";
  if (local.length <= 5) return `+91 ${local}`;
  return `+91 ${local.slice(0, 5)} ${local.slice(5)}`;
}

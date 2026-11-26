const AUTH_KEY = "propenu.serviceProviderAuth";

export const providerServices = {
  home_loan: { name: "Home Loan", registrationPath: "/service-provider/register", pagePath: "/home-loans" },
  interior: { name: "Interior Design", registrationPath: "/service-provider/register?service=interior", pagePath: "/service-provider/account?service=interior" },
  construction: { name: "Construction", registrationPath: "/service-provider/register?service=construction", pagePath: "/construction-services" },
} as const;

export type ProviderService = keyof typeof providerServices;

export type ProviderServiceEntry = {
  service?: string;
  status?: string;
  bank?: { name?: string };
  details?: {
    companyName?: string;
    yearEstablished?: string;
    serviceLocation?: string;
    logo?: { url?: string };
    portfolio?: { url?: string; name?: string }[];
  };
};

export type ProviderAccount = {
  _id: string;
  phone: string;
  phoneVerified?: boolean;
  isActive?: boolean;
  profile?: Partial<Record<"fullName" | "email" | "address" | "state" | "city" | "pincode", string>>;
  services?: ProviderServiceEntry[];
  interiorVerification?: Record<"pan" | "gst" | "business_registration", {
    status: "approved" | "uploaded" | "missing";
    approvedAt: string | null;
  }>;
};

export type ServiceProviderAuth = {
  token: string;
  providerId: string;
  phone: string;
  fullName: string;
  services?: ProviderService[];
  activeService?: ProviderService;
};

export const providerLandingPath = (service?: ProviderService) =>
  service ? providerServices[service].pagePath : "/service-provider";

export function providerAuthFromAccount(
  credentials: ServiceProviderAuth,
  provider: ProviderAccount,
  preferred?: string | null,
): ServiceProviderAuth {
  const entries = (provider.services || []).filter(
    (entry): entry is ProviderServiceEntry & { service: ProviderService } =>
      Boolean(entry.service && Object.prototype.hasOwnProperty.call(providerServices, entry.service)),
  );
  const services = [...new Set(entries.map((entry) => entry.service))];
  const selected = services.find((service) => service === preferred);
  const activeService = selected || entries.find((entry) => entry.status && entry.status !== "draft")?.service || services[0];
  return {
    token: credentials.token,
    providerId: credentials.providerId,
    phone: provider.phone || credentials.phone,
    fullName: provider.profile?.fullName || credentials.fullName,
    services,
    activeService,
  };
}

export const readServiceProviderAuth = (): ServiceProviderAuth | null => {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(AUTH_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ServiceProviderAuth;
    if (!parsed?.token || !parsed?.providerId || !parsed?.phone) return null;
    return parsed;
  } catch {
    return null;
  }
};

export const writeServiceProviderAuth = (auth: ServiceProviderAuth) => {
  window.localStorage.setItem(AUTH_KEY, JSON.stringify(auth));
  window.dispatchEvent(new Event("propenu:service-provider-auth"));
};

export const clearServiceProviderAuth = () => {
  window.localStorage.removeItem(AUTH_KEY);
  window.dispatchEvent(new Event("propenu:service-provider-auth"));
};

export async function loadVerifiedProviderCompany(signal: AbortSignal) {
  const auth = readServiceProviderAuth();
  if (!auth) return null;

  const response = await fetch(
    `${process.env.NEXT_PUBLIC_API_URL}/api/users/service-providers/${auth.providerId}`,
    { headers: { Authorization: `Bearer ${auth.token}` }, signal },
  );
  if (!response.ok) return null;

  const { provider } = await response.json() as { provider?: ProviderAccount };
  if (!provider?.phoneVerified || provider.isActive === false || !provider.profile) return null;
  return { provider, profile: provider.profile, token: auth.token };
}

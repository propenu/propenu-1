import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import User from "../models/userModel";
import ServiceProvider, {
  BANK_TYPES,
  IServiceProviderEntry,
  SERVICE_PROVIDER_SERVICES,
  ServiceProviderService,
} from "../models/serviceProviderModel";
import DeletedServiceProvider from "../models/deletedServiceProviderModel";
import { AuthRequest } from "../middlewares/authMiddleware";
import { genOtp } from "../utils/genOtp";
import {
  saveOtpToRedis,
  verifyAndConsumeOtpWithReason,
} from "../utils/saveOtpRedis";
import { sendOtpWhatsApp } from "../utils/whatsapp";
import { uploadToS3 } from "../utils/s3Upload";
import s3 from "../config/s3";

const JWT_SECRET = process.env.JWT_SECRET || "dev-secret";
const HOME_LOAN: ServiceProviderService = "home_loan";
const INTERIOR: ServiceProviderService = "interior";
const CONSTRUCTION: ServiceProviderService = "construction";
const VERIFICATION_DOCUMENTS = ["pan", "gst", "business_registration"] as const;
const PREVIEW_CONTENT_TYPES = new Map([
  ["pdf", "application/pdf"],
  ["png", "image/png"],
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["webp", "image/webp"],
]);

const asDetails = (value: unknown) =>
  value && typeof value === "object" && !Array.isArray(value)
    ? ({ ...(value as Record<string, unknown>) } as Record<string, unknown>)
    : ({} as Record<string, unknown>);

type ProviderToken = {
  purpose: "service_provider";
  providerId: string;
  phone: string;
};

const fail = (res: Response, status: number, message: string) =>
  res.status(status).json({ message });

export const normalizeIndianMobile = (input?: string) => {
  const digits = String(input || "").replace(/\D/g, "");
  const local =
    digits.length === 12 && digits.startsWith("91")
      ? digits.slice(2)
      : digits.length === 11 && digits.startsWith("0")
        ? digits.slice(1)
        : digits;
  if (!/^[6-9]\d{9}$/.test(local)) return null;
  return `+91${local}`;
};

const cleanText = (value: unknown, max: number) =>
  String(value ?? "").trim().slice(0, max);

const isService = (value: string): value is ServiceProviderService =>
  (SERVICE_PROVIDER_SERVICES as readonly string[]).includes(value);

const readProfile = (body: any) => {
  const profile = {
    fullName: cleanText(
      body?.companyName ?? body?.profile?.companyName ?? body?.fullName ?? body?.profile?.fullName,
      80,
    ),
    email: cleanText(body?.email ?? body?.profile?.email, 120).toLowerCase(),
    address: cleanText(body?.address ?? body?.profile?.address, 200),
    state: cleanText(body?.state ?? body?.profile?.state, 60),
    city: cleanText(body?.city ?? body?.profile?.city, 60),
    pincode: cleanText(body?.pincode ?? body?.profile?.pincode, 6).replace(/\D/g, ""),
  };

  if (profile.fullName.length < 3) return { error: "Enter the company name" };
  if (!/^\S+@\S+\.\S+$/.test(profile.email)) return { error: "Enter a valid email address" };
  if (profile.address.length < 5) return { error: "Enter the address" };
  if (profile.state.length < 2) return { error: "Select the state" };
  if (profile.city.length < 2) return { error: "Enter the city" };
  if (!/^\d{6}$/.test(profile.pincode)) return { error: "Enter a 6-digit PIN code" };
  return { profile };
};

const readBank = (body: any) => {
  const source = body?.bank;
  if (!source) return { bank: undefined as IServiceProviderEntry["bank"] };
  const website = cleanText(source.website, 300);
  if (website && !/^https?:\/\/\S+$/i.test(website)) {
    return { error: "Bank website must start with http:// or https://" };
  }
  const bank = {
    name: cleanText(source.name, 120),
    type: cleanText(source.type, 80),
    website,
    address: cleanText(source.address, 200),
    state: cleanText(source.state, 60),
    city: cleanText(source.city, 60),
    pincode: cleanText(source.pincode, 6).replace(/\D/g, ""),
  };
  if (bank.name.length < 2) return { error: "Enter the bank name" };
  if (!(BANK_TYPES as readonly string[]).includes(bank.type)) {
    return { error: "Select a bank type" };
  }
  if (bank.address.length < 5) return { error: "Enter the bank address" };
  if (bank.state.length < 2) return { error: "Select the bank state" };
  if (bank.city.length < 2) return { error: "Enter the bank city" };
  if (!/^\d{6}$/.test(bank.pincode)) return { error: "Enter the bank PIN code" };
  return { bank };
};

const readRepresentative = (body: any) => {
  const source = body?.representative;
  if (!source) return { representative: undefined as IServiceProviderEntry["representative"] };
  const phone = normalizeIndianMobile(source.phone);
  const representative = {
    name: cleanText(source.name, 80),
    designation: cleanText(source.designation, 80),
    email: cleanText(source.email, 120).toLowerCase(),
    phone: phone || "",
  };
  if (representative.name.length < 3) return { error: "Enter the representative name" };
  if (representative.designation.length < 2) return { error: "Enter the designation" };
  if (!/^\S+@\S+\.\S+$/.test(representative.email)) {
    return { error: "Enter the official email address" };
  }
  if (!phone) return { error: "Enter a valid representative mobile number" };
  return { representative };
};

const readAmount = (value: unknown) => {
  const digits = String(value ?? "").replace(/[^\d.]/g, "");
  if (!digits) return null;
  const amount = Number(digits);
  return Number.isFinite(amount) ? amount : null;
};

const readLoanProduct = (body: any) => {
  const source = body?.loanProduct;
  if (!source) return { loanProduct: undefined as IServiceProviderEntry["loanProduct"] };
  const minAmount = readAmount(source.minAmount);
  const maxAmount = readAmount(source.maxAmount);
  const minInterestRate = readAmount(source.minInterestRate);
  const maxInterestRate = readAmount(source.maxInterestRate);
  const tenure = cleanText(source.tenure, 80) || "Up to 30 years";
  const processingFee =
    cleanText(source.processingFee, 160) || "0.50% of loan amount + applicable taxes";
  if (minAmount == null || minAmount <= 0) return { error: "Enter the minimum loan amount" };
  if (maxAmount == null || maxAmount < minAmount) {
    return { error: "Maximum loan amount must be at least the minimum" };
  }
  if (minInterestRate == null || minInterestRate < 0 || minInterestRate > 100) {
    return { error: "Enter the minimum interest rate" };
  }
  if (
    maxInterestRate == null ||
    maxInterestRate < minInterestRate ||
    maxInterestRate > 100
  ) {
    return { error: "Maximum interest rate must be at least the minimum" };
  }
  return {
    loanProduct: {
      minAmount,
      maxAmount,
      minInterestRate,
      maxInterestRate,
      tenure,
      processingFee,
    },
  };
};

const signProviderToken = (providerId: string, phone: string) =>
  jwt.sign(
    { purpose: "service_provider", providerId, phone } satisfies ProviderToken,
    JWT_SECRET,
    { expiresIn: "7d" },
  );

const readProviderToken = (req: Request): ProviderToken | null => {
  const header = String(req.headers.authorization || "");
  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
  if (!token) return null;
  try {
    const payload = jwt.verify(token, JWT_SECRET) as ProviderToken;
    if (payload?.purpose !== "service_provider" || !payload.providerId) return null;
    return payload;
  } catch {
    return null;
  }
};

const isDummyOtp = (phone: string, otp: string) => {
  const dummyPhone = String(process.env.DUMMY_LOGIN_PHONE || "").replace(/\D/g, "");
  const dummyOtp = String(process.env.DUMMY_LOGIN_OTP || "").trim();
  const local = phone.replace(/\D/g, "").slice(-10);
  return Boolean(dummyPhone && dummyOtp && local === dummyPhone.slice(-10) && otp === dummyOtp);
};

const ensureEntry = (
  services: IServiceProviderEntry[],
  service: ServiceProviderService,
) => {
  if (!services.find((item) => item.service === service)) {
    const created: IServiceProviderEntry = {
      service,
      status: "draft",
      currentStep: 1,
    };
    if (service !== HOME_LOAN) created.details = {};
    services.push(created);
  }
  const entry = services[services.length - 1]?.service === service
    ? services[services.length - 1]
    : services.find((item) => item.service === service);
  if (!entry) return { error: "Unable to open this service" as const };
  if (entry.status === "approved") {
    return { error: "This service is already approved" as const };
  }
  return { entry };
};

const publicProvider = (doc: any) => {
  const plain = typeof doc.toObject === "function" ? doc.toObject() : doc;
  return {
    _id: String(plain._id),
    phone: plain.phone,
    phoneVerified: Boolean(plain.phoneVerified),
    phoneVerifiedAt: plain.phoneVerifiedAt || null,
    isActive: plain.isActive !== false,
    profile: plain.profile,
    services: Array.isArray(plain.services) ? plain.services : [],
    createdAt: plain.createdAt,
    updatedAt: plain.updatedAt,
  };
};

const PROVIDER_INACTIVE =
  "This provider account is deactivated. Contact Propenu support.";

const phoneLookupValues = (phone: string) => {
  const digits = phone.replace(/\D/g, "");
  const local = digits.startsWith("91") && digits.length === 12 ? digits.slice(2) : digits;
  return [phone, digits, local, `91${local}`, `+91${local}`];
};

const userHasPhone = async (phone: string) =>
  Boolean(await User.exists({ phone: { $in: phoneLookupValues(phone) } }));

const PHONE_TAKEN = "This phone number is already registered. Enter a new phone number.";

const phoneIsTaken = async (phone: string) => {
  if (await userHasPhone(phone)) return true;
  return Boolean(await ServiceProvider.exists({ phone: { $in: phoneLookupValues(phone) } }));
};

const EMAIL_TAKEN = "This email is already registered. Enter a new email address.";

const emailIsTaken = async (email: string, phone?: string) => {
  const normalized = email.trim().toLowerCase();
  if (await User.exists({ email: normalized })) return true;
  const filter: { "profile.email": string; phone?: { $ne: string } } = {
    "profile.email": normalized,
  };
  if (phone) filter.phone = { $ne: phone };
  return Boolean(await ServiceProvider.exists(filter));
};

const signPhoneToken = (phone: string) =>
  jwt.sign({ purpose: "service_provider_phone", phone }, JWT_SECRET, { expiresIn: "30m" });

const readPhoneToken = (token: unknown) => {
  try {
    const payload = jwt.verify(String(token || ""), JWT_SECRET) as {
      purpose?: string;
      phone?: string;
    };
    if (payload.purpose !== "service_provider_phone") return null;
    return payload;
  } catch {
    return null;
  }
};

const deliverPhoneOtp = async (phone: string, otp: string) => {
  await saveOtpToRedis(phone, otp);
  if (process.env.NODE_ENV !== "production") {
    console.log(`Service provider phone OTP for ${phone}: ${otp}`);
  }
  try {
    await sendOtpWhatsApp(phone, otp);
  } catch (error) {
    if (process.env.NODE_ENV === "production") throw error;
    console.warn(
      "Phone OTP was not delivered. The code is in the user-service log.",
      error instanceof Error ? error.message : error,
    );
  }
};

export const checkServiceProviderEmail = async (req: Request, res: Response) => {
  try {
    const email = cleanText(req.body?.email, 120).toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(email)) return fail(res, 400, "Enter a valid email address");
    const phone = normalizeIndianMobile(req.body?.phone);
    if (phone ? await emailIsTaken(email, phone) : await emailIsTaken(email)) {
      return fail(res, 409, EMAIL_TAKEN);
    }
    return res.status(200).json({ available: true });
  } catch (error) {
    console.error("service provider email check failed:", error);
    return fail(res, 500, "Unable to check this email");
  }
};

const findProviderByPhone = async (phone: string) =>
  ServiceProvider.findOne({ phone: { $in: phoneLookupValues(phone) } });

const PROVIDER_LOGIN_MISSING =
  "This phone is not registered as a service provider. Join as a provider first.";

export const requestServiceProviderOtp = async (req: Request, res: Response) => {
  try {
    const phone = normalizeIndianMobile(req.body?.phone);
    if (!phone) return fail(res, 400, "Enter a valid Indian mobile number");
    if (await phoneIsTaken(phone)) return fail(res, 409, PHONE_TAKEN);

    if (!isDummyOtp(phone, String(process.env.DUMMY_LOGIN_OTP || ""))) {
      const otp = genOtp();
      await deliverPhoneOtp(phone, otp);
    }

    return res.status(200).json({ message: "OTP sent successfully" });
  } catch (error: any) {
    console.error("service provider otp request failed:", error);
    return fail(res, 500, error?.message || "Unable to send OTP");
  }
};

export const requestServiceProviderLoginOtp = async (req: Request, res: Response) => {
  try {
    const phone = normalizeIndianMobile(req.body?.phone);
    if (!phone) return fail(res, 400, "Enter a valid Indian mobile number");

    const provider = await findProviderByPhone(phone);
    if (!provider) return fail(res, 404, PROVIDER_LOGIN_MISSING);
    if (provider.isActive === false) return fail(res, 403, PROVIDER_INACTIVE);

    if (!isDummyOtp(phone, String(process.env.DUMMY_LOGIN_OTP || ""))) {
      const otp = genOtp();
      await deliverPhoneOtp(phone, otp);
    }

    return res.status(200).json({ message: "OTP sent successfully" });
  } catch (error: any) {
    console.error("service provider login otp request failed:", error);
    return fail(res, 500, error?.message || "Unable to send OTP");
  }
};

export const verifyServiceProviderLoginOtp = async (req: Request, res: Response) => {
  try {
    const otp = cleanText(req.body?.otp, 8);
    if (!otp) return fail(res, 400, "Enter the OTP");

    const phone = normalizeIndianMobile(req.body?.phone);
    if (!phone) return fail(res, 400, "Enter a valid Indian mobile number");

    const provider = await findProviderByPhone(phone);
    if (!provider) return fail(res, 404, PROVIDER_LOGIN_MISSING);
    if (provider.isActive === false) return fail(res, 403, PROVIDER_INACTIVE);

    const otpOk = isDummyOtp(phone, otp)
      ? true
      : (await verifyAndConsumeOtpWithReason(phone, otp)).valid;
    if (!otpOk) return fail(res, 400, "That OTP is incorrect or expired");

    provider.phoneVerified = true;
    provider.phoneVerifiedAt = new Date();
    await provider.save();

    return res.status(200).json({
      message: "Logged in",
      token: signProviderToken(String(provider._id), provider.phone),
      provider: publicProvider(provider),
    });
  } catch (error: any) {
    console.error("service provider login otp verify failed:", error);
    return fail(res, 500, "Unable to verify OTP");
  }
};

export const verifyServiceProviderOtp = async (req: Request, res: Response) => {
  try {
    const otp = cleanText(req.body?.otp, 8);
    if (!otp) return fail(res, 400, "Enter the OTP");

    const phone = normalizeIndianMobile(req.body?.phone);
    if (!phone) return fail(res, 400, "Enter a valid Indian mobile number");
    if (await phoneIsTaken(phone)) return fail(res, 409, PHONE_TAKEN);
    const otpOk = isDummyOtp(phone, otp)
      ? true
      : (await verifyAndConsumeOtpWithReason(phone, otp)).valid;
    if (!otpOk) return fail(res, 400, "That OTP is incorrect or expired");

    return res.status(200).json({
      message: "Phone verified",
      phone,
      phoneToken: signPhoneToken(phone),
    });
  } catch (error: any) {
    console.error("service provider otp verify failed:", error);
    return fail(res, 500, "Unable to verify OTP");
  }
};

export const confirmServiceProviderContact = async (req: Request, res: Response) => {
  try {
    const phoneAuth = readPhoneToken(req.body?.phoneToken);
    const phone = normalizeIndianMobile(phoneAuth?.phone);
    if (!phone) return fail(res, 401, "Verify the phone number");
    if (await phoneIsTaken(phone)) return fail(res, 409, PHONE_TAKEN);

    const profileResult = readProfile(req.body);
    if ("error" in profileResult) return fail(res, 400, profileResult.error);
    if (await emailIsTaken(profileResult.profile.email, phone)) return fail(res, 409, EMAIL_TAKEN);

    const provider = await ServiceProvider.findOneAndUpdate(
      { phone },
      {
        $set: {
          phone,
          phoneVerified: true,
          phoneVerifiedAt: new Date(),
          profile: profileResult.profile,
        },
        $setOnInsert: { services: [] },
      },
      { new: true, upsert: true, setDefaultsOnInsert: true },
    );

    return res.status(200).json({
      message: "Contact verified",
      token: signProviderToken(String(provider._id), phone),
      provider: publicProvider(provider),
    });
  } catch (error: any) {
    console.error("service provider confirm failed:", error);
    return fail(res, 500, "Unable to save this profile");
  }
};

const loadOwnedProvider = async (req: Request, res: Response, includeApprovals = false) => {
  const auth = readProviderToken(req);
  const id = String(req.params.id || "");
  if (!auth || auth.providerId !== id) {
    fail(res, 401, "Verify the phone number to continue this registration");
    return null;
  }
  const query = ServiceProvider.findById(id);
  if (includeApprovals) query.select("+documentApprovals");
  const provider = await query;
  if (!provider || provider.phone !== auth.phone) {
    fail(res, 404, "Registration not found");
    return null;
  }
  if (provider.isActive === false) {
    fail(res, 403, PROVIDER_INACTIVE);
    return null;
  }
  return provider;
};

const PROVIDER_STATUSES = ["draft", "submitted", "under_review", "approved", "rejected"] as const;
type ProviderListStatus = (typeof PROVIDER_STATUSES)[number];

const isProviderStatus = (value: string): value is ProviderListStatus =>
  (PROVIDER_STATUSES as readonly string[]).includes(value);

const escapeRegex = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const ADMIN_PROVIDER_FIELDS =
  "phone isActive profile.fullName profile.email profile.address profile.state profile.city profile.pincode services.service services.status services.bank services.representative services.loanProduct services.details.companyName services.details.yearEstablished services.details.serviceLocation services.details.logo createdAt updatedAt";

const toAdminProvider = (doc: any, serviceName: string) => {
  const entry =
    (doc.services || []).find((item: IServiceProviderEntry) => item.service === serviceName) ||
    ({} as IServiceProviderEntry);
  const details = asDetails(entry.details);
  return {
    id: String(doc._id),
    fullName: doc.profile?.fullName || "",
    phone: doc.phone,
    email: doc.profile?.email || "",
    address: doc.profile?.address || "",
    city: doc.profile?.city || "",
    state: doc.profile?.state || "",
    pincode: doc.profile?.pincode || "",
    registeredAt: doc.createdAt,
    updatedAt: doc.updatedAt,
    isActive: doc.isActive !== false,
    status: entry.status || "draft",
    bankName: entry.bank?.name || "",
    bankType: entry.bank?.type || "",
    bankAddress: entry.bank?.address || "",
    bankCity: entry.bank?.city || "",
    bankState: entry.bank?.state || "",
    bankPincode: entry.bank?.pincode || "",
    website: entry.bank?.website || "",
    logoUrl: entry.bank?.logo?.url || cleanText(asDetails(details.logo).url, 2048),
    companyName: cleanText(details.companyName, 120) || doc.profile?.fullName || "",
    yearEstablished: cleanText(details.yearEstablished, 10),
    serviceLocation: cleanText(details.serviceLocation, 500),
    representativeName: entry.representative?.name || "",
    representativeDesignation: entry.representative?.designation || "",
    representativeEmail: entry.representative?.email || "",
    representativePhone: entry.representative?.phone || "",
    minAmount: entry.loanProduct?.minAmount ?? null,
    maxAmount: entry.loanProduct?.maxAmount ?? null,
    minInterestRate: entry.loanProduct?.minInterestRate ?? null,
    maxInterestRate: entry.loanProduct?.maxInterestRate ?? null,
    tenure: entry.loanProduct?.tenure || "",
    processingFee: entry.loanProduct?.processingFee || "",
  };
};

export const listAdminServiceProviders = async (req: Request, res: Response) => {
  try {
    const serviceName = cleanText(req.query?.service || HOME_LOAN, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const statusRaw = cleanText(req.query?.status || "all", 20);
    if (statusRaw !== "all" && !isProviderStatus(statusRaw)) {
      return fail(res, 400, "Select a status");
    }

    const page = Math.max(1, Math.min(10_000, Math.floor(Number(req.query?.page) || 1)));
    const limit = Math.max(1, Math.min(50, Math.floor(Number(req.query?.limit) || 20)));
    const q = cleanText(req.query?.q, 80);

    const serviceMatch: Record<string, unknown> = { service: serviceName };
    if (statusRaw !== "all") serviceMatch.status = statusRaw;

    const filter: Record<string, unknown> = {
      "services.service": serviceName,
      services: { $elemMatch: serviceMatch },
    };

    if (q.length >= 2) {
      const pattern = new RegExp(escapeRegex(q), "i");
      const digits = q.replace(/\D/g, "");
      const or: Record<string, unknown>[] = [
        { "profile.fullName": pattern },
        { "profile.email": pattern },
        { "profile.city": pattern },
        { "profile.state": pattern },
        { services: { $elemMatch: {
          service: serviceName,
          $or: [{ "bank.name": pattern }, { "details.companyName": pattern }, { "details.serviceLocation": pattern }],
        } } },
      ];
      if (digits.length >= 4) or.push({ phone: new RegExp(escapeRegex(digits)) });
      filter.$or = or;
    }

    const countMatch: Record<string, unknown> = { "services.service": serviceName };
    if (filter.$or) countMatch.$or = filter.$or;

    const [docs, total, grouped] = await Promise.all([
      ServiceProvider.find(filter)
        .select(ADMIN_PROVIDER_FIELDS)
        .sort({ updatedAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      ServiceProvider.countDocuments(filter),
      ServiceProvider.aggregate<{ _id: string; count: number }>([
        { $match: countMatch },
        { $unwind: "$services" },
        { $match: { "services.service": serviceName } },
        { $group: { _id: "$services.status", count: { $sum: 1 } } },
      ]),
    ]);

    const counts: Record<"all" | ProviderListStatus, number> = {
      all: 0,
      draft: 0,
      submitted: 0,
      under_review: 0,
      approved: 0,
      rejected: 0,
    };
    for (const row of grouped) {
      const key = String(row._id || "");
      if (isProviderStatus(key)) counts[key] = row.count;
      counts.all += Number(row.count) || 0;
    }

    const data = docs.map((doc) => toAdminProvider(doc, serviceName));

    return res.status(200).json({
      data,
      meta: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
        counts,
      },
    });
  } catch (error) {
    console.error("admin service provider list failed:", error);
    return fail(res, 500, "Unable to load service providers");
  }
};

export const getAdminServiceProvider = async (req: Request, res: Response) => {
  try {
    const id = cleanText(req.params?.id, 40);
    if (!mongoose.Types.ObjectId.isValid(id)) return fail(res, 404, "Provider not found");

    const serviceName = cleanText(req.query?.service || HOME_LOAN, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const doc = await ServiceProvider.findOne({
      _id: id,
      "services.service": serviceName,
    })
      .select(`${ADMIN_PROVIDER_FIELDS} services.details.portfolio services.details.documents +documentApprovals`)
      .lean();
    if (!doc) return fail(res, 404, "Provider not found");

    const provider = toAdminProvider(doc, serviceName);
    const details = asDetails(doc.services.find((entry) => entry.service === serviceName)?.details);
    const documents = asDetails(details.documents);
    const approvals = asDetails(asDetails(doc.documentApprovals)[serviceName]);
    const verificationDocuments = VERIFICATION_DOCUMENTS.map((kind) => {
      const file = asDetails(documents[kind]);
      const key = cleanText(file.key, 1024);
      const prefix = `service-providers/${id}/${serviceName}/${kind}-`;
      const version = key.startsWith(prefix) ? key : "";
      const approval = asDetails(approvals[kind]);
      return {
        kind,
        name: cleanText(file.name, 255),
        uploaded: Boolean(key || file.url),
        version,
        approvedAt: version && approval.fileKey === version ? approval.approvedAt || null : null,
      };
    });
    return res.set("Cache-Control", "no-store").status(200).json({
      provider: {
        ...provider,
        status: (serviceName === INTERIOR || serviceName === CONSTRUCTION) &&
          ["submitted", "under_review"].includes(provider.status) && verificationDocuments.every((file) => file.approvedAt)
          ? "approved"
          : provider.status === "submitted" && verificationDocuments.some((file) => file.approvedAt)
          ? "under_review"
          : provider.status,
        portfolio: (Array.isArray(details.portfolio) ? details.portfolio : []).map((item) => {
          const file = asDetails(item);
          return { name: cleanText(file.name, 255), url: cleanText(file.url, 2048) };
        }),
        verificationDocuments,
      },
    });
  } catch (error) {
    console.error("admin service provider load failed:", error);
    return fail(res, 500, "Unable to load this provider");
  }
};

export const openAdminServiceProviderDocument = async (req: Request, res: Response) => {
  try {
    const id = cleanText(req.params.id, 40);
    const service = cleanText(req.query.service, 40);
    const kind = VERIFICATION_DOCUMENTS.find((item) => item === req.params.kind);
    const version = cleanText(req.query.version, 1024);
    if (!mongoose.Types.ObjectId.isValid(id)) return fail(res, 404, "Provider not found");
    if (!isService(service) || !kind) return fail(res, 400, "Select a verification document");

    const doc = await ServiceProvider.findOne({
      _id: id,
      services: { $elemMatch: { service, [`details.documents.${kind}.key`]: version } },
    }).select("_id").lean();
    if (!doc || !version.startsWith(`service-providers/${id}/${service}/${kind}-`)) {
      return fail(res, 409, "This document changed. Open the latest upload.");
    }

    const bucket = process.env.AWS_S3_BUCKET;
    if (!bucket) return fail(res, 503, "Document storage is unavailable");
    const contentType = PREVIEW_CONTENT_TYPES.get(version.split(".").pop() || "");
    const url = await s3.getSignedUrlPromise("getObject", {
      Bucket: bucket,
      Key: version,
      Expires: 300,
      ResponseContentDisposition: contentType ? "inline" : "attachment",
      ResponseContentType: contentType || "application/octet-stream",
    });
    return res.set("Cache-Control", "no-store").status(200).json({ url });
  } catch (error) {
    console.error("service provider document preview failed:", error);
    return fail(res, 500, "Unable to open this document");
  }
};

export const approveAdminServiceProviderDocument = async (req: AuthRequest, res: Response) => {
  try {
    const id = cleanText(req.params.id, 40);
    const service = cleanText(req.body?.service, 40);
    const kind = VERIFICATION_DOCUMENTS.find((item) => item === req.params.kind);
    const version = cleanText(req.body?.version, 1024);
    const reviewer = req.user?.id;
    if (!reviewer) return fail(res, 401, "Unauthorized");
    if (!mongoose.Types.ObjectId.isValid(id)) return fail(res, 404, "Provider not found");
    if (!isService(service) || !kind) return fail(res, 400, "Select a verification document");
    if (!version.startsWith(`service-providers/${id}/${service}/${kind}-`)) {
      return fail(res, 400, "Select an uploaded verification document");
    }

    const approvalPath = `documentApprovals.${service}.${kind}`;
    const matchingFile = {
      _id: id,
      services: { $elemMatch: { service, [`details.documents.${kind}.key`]: version } },
    };
    const approvedAt = new Date();
    const result = await ServiceProvider.updateOne(
      { ...matchingFile, [`${approvalPath}.fileKey`]: { $ne: version } },
      { $set: { [approvalPath]: { fileKey: version, approvedAt, approvedBy: reviewer } } },
    );
    if (!result.matchedCount && !(await ServiceProvider.exists({
      ...matchingFile,
      [`${approvalPath}.fileKey`]: version,
    }))) {
      return fail(res, 409, "The document changed. Open the latest upload before approving.");
    }
    const review = await ServiceProvider.updateOne(
      {
        _id: id,
        [`${approvalPath}.fileKey`]: version,
        services: { $elemMatch: { service, status: "submitted", [`details.documents.${kind}.key`]: version } },
      },
      { $set: { "services.$.status": "under_review" } },
    );
    const business = service === INTERIOR || service === CONSTRUCTION;
    const current = business
      ? await ServiceProvider.findOne(matchingFile).select("services +documentApprovals").lean()
      : null;
    const entry = current?.services.find((item) => item.service === service);
    const documents = asDetails(asDetails(entry?.details).documents);
    const approvals = asDetails(asDetails(current?.documentApprovals)[service]);
    const documentKeys: Record<string, string> = {};
    const approvalKeys: Record<string, string> = {};
    const allApproved = business && VERIFICATION_DOCUMENTS.every((documentKind) => {
      const key = cleanText(asDetails(documents[documentKind]).key, 1024);
      const approval = asDetails(approvals[documentKind]);
      if (!key.startsWith(`service-providers/${id}/${service}/${documentKind}-`) ||
          approval.fileKey !== key || !approval.approvedAt) return false;
      documentKeys[`details.documents.${documentKind}.key`] = key;
      approvalKeys[`documentApprovals.${service}.${documentKind}.fileKey`] = key;
      return true;
    });
    const completion = allApproved && await ServiceProvider.updateOne(
      {
        _id: id,
        ...approvalKeys,
        services: { $elemMatch: { service, status: { $in: ["submitted", "under_review"] }, ...documentKeys } },
      },
      { $set: { "services.$.status": "approved" } },
    );
    return res.status(200).json({
      message: "Document approved",
      approvedAt: result.matchedCount ? approvedAt : null,
      applicationStatus: (completion && completion.modifiedCount) || entry?.status === "approved"
        ? "approved"
        : review.modifiedCount ? "under_review" : null,
    });
  } catch (error) {
    console.error("service provider document approval failed:", error);
    return fail(res, 500, "Unable to approve this document");
  }
};

export const listPublicServiceProviders = async (req: Request, res: Response) => {
  try {
    const serviceName = cleanText(req.query?.service || HOME_LOAN, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const docs = await ServiceProvider.find({
      isActive: { $ne: false },
      services: {
        $elemMatch: {
          service: serviceName,
          status: { $in: ["submitted", "approved"] },
        },
      },
    })
      .sort({ updatedAt: -1 })
      .limit(24)
      .lean();

    const providers = docs.flatMap((doc) => {
      const entry = (doc.services || []).find(
        (item) =>
          item.service === serviceName &&
          (item.status === "submitted" || item.status === "approved"),
      );
      if (!entry) return [];
      return [
        {
          id: String(doc._id),
          name: doc.profile?.fullName || "",
          phone: doc.phone,
          email: doc.profile?.email || "",
          city: doc.profile?.city || "",
          state: doc.profile?.state || "",
          address: doc.profile?.address || "",
          pincode: doc.profile?.pincode || "",
          bank: entry.bank || null,
          representative: entry.representative || null,
          loanProduct: entry.loanProduct || null,
        },
      ];
    });

    return res.status(200).json({ providers });
  } catch (error) {
    console.error("service provider list failed:", error);
    return fail(res, 500, "Unable to load providers");
  }
};

export const getServiceProvider = async (req: Request, res: Response) => {
  try {
    const provider = await loadOwnedProvider(req, res, true);
    if (!provider) return;
    const interior = provider.services.find((entry) => entry.service === INTERIOR);
    const documents = asDetails(asDetails(interior?.details).documents);
    const approvals = asDetails(asDetails(provider.documentApprovals)[INTERIOR]);
    const interiorVerification = interior && Object.fromEntries(VERIFICATION_DOCUMENTS.map((kind) => {
      const file = asDetails(documents[kind]);
      const key = cleanText(file.key, 1024);
      const version = key.startsWith(`service-providers/${provider.id}/${INTERIOR}/${kind}-`) ? key : "";
      const approval = asDetails(approvals[kind]);
      const approvedAt = version && approval.fileKey === version ? approval.approvedAt || null : null;
      const status = approvedAt ? "approved" : key || file.url ? "uploaded" : "missing";
      return [kind, { status, approvedAt }];
    }));
    return res.set("Cache-Control", "no-store").status(200).json({
      provider: { ...publicProvider(provider), interiorVerification },
    });
  } catch (error) {
    console.error("service provider load failed:", error);
    return fail(res, 500, "Unable to load registration");
  }
};

export const saveServiceProviderStep = async (req: Request, res: Response) => {
  try {
    const provider = await loadOwnedProvider(req, res);
    if (!provider) return;

    const serviceName = cleanText(req.body?.service, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const ensured = ensureEntry(provider.services, serviceName);
    if ("error" in ensured && ensured.error) return fail(res, 409, ensured.error);
    const entry = ensured.entry;

    if (req.body?.profile) {
      const profileResult = readProfile(req.body.profile);
      if ("error" in profileResult) return fail(res, 400, profileResult.error);
      if (await emailIsTaken(profileResult.profile.email, provider.phone)) {
        return fail(res, 409, EMAIL_TAKEN);
      }
      provider.profile = profileResult.profile;
    }

    if (serviceName === HOME_LOAN) {
      const bankResult = readBank(req.body);
      if ("error" in bankResult && bankResult.error) return fail(res, 400, bankResult.error);
      const representativeResult = readRepresentative(req.body);
      if ("error" in representativeResult && representativeResult.error) {
        return fail(res, 400, representativeResult.error);
      }
      const loanResult = readLoanProduct(req.body);
      if ("error" in loanResult && loanResult.error) return fail(res, 400, loanResult.error);

      if (bankResult.bank) {
        entry.bank = { ...(entry.bank || {}), ...bankResult.bank, logo: entry.bank?.logo || null };
      }
      if (representativeResult.representative) {
        entry.representative = representativeResult.representative;
      }
      if (loanResult.loanProduct) entry.loanProduct = loanResult.loanProduct;
    } else if (req.body?.details && typeof req.body.details === "object") {
      const details = asDetails(entry.details);
      const input = asDetails(req.body.details);
      if ("companyName" in input) details.companyName = cleanText(input.companyName, 120);
      if ("yearEstablished" in input) details.yearEstablished = cleanText(input.yearEstablished, 10);
      if ("serviceLocation" in input) details.serviceLocation = cleanText(input.serviceLocation, 500);
      entry.details = details;
    }

    const step = Number(req.body?.currentStep);
    if (Number.isFinite(step)) entry.currentStep = Math.min(5, Math.max(1, step));
    if (entry.status === "rejected") entry.status = "draft";

    provider.markModified("services");
    await provider.save();
    return res.status(200).json({
      message: "Saved",
      provider: publicProvider(provider),
    });
  } catch (error) {
    console.error("service provider save failed:", error);
    return fail(res, 500, "Unable to save this step");
  }
};

export const uploadServiceProviderLogo = async (req: Request, res: Response) => {
  try {
    const provider = await loadOwnedProvider(req, res);
    if (!provider) return;
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) return fail(res, 400, "Choose a PNG, JPG, or SVG up to 2 MB");

    const serviceName = cleanText(req.body?.service || req.query?.service || HOME_LOAN, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const extension = (file.originalname.split(".").pop() || "png")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 5) || "png";
    const uploaded = await uploadToS3({
      buffer: file.buffer,
      key: `service-providers/${provider._id}/${serviceName}-logo-${Date.now()}.${extension}`,
      mimetype: file.mimetype,
    });

    const ensured = ensureEntry(provider.services, serviceName);
    if ("error" in ensured && ensured.error) return fail(res, 409, ensured.error);
    const logo = { url: uploaded.url, key: uploaded.key };

    if (serviceName === HOME_LOAN) {
      ensured.entry.bank = {
        ...(ensured.entry.bank || {}),
        logo,
      };
    } else {
      const details = asDetails(ensured.entry.details);
      details.logo = logo;
      ensured.entry.details = details;
    }

    provider.markModified("services");
    await provider.save();

    return res.status(200).json({
      message: "Logo saved",
      logo,
      provider: publicProvider(provider),
    });
  } catch (error: any) {
    console.error("service provider logo failed:", error);
    return fail(res, 500, error?.message || "Unable to save the logo");
  }
};

const BUSINESS_ASSET_KINDS = [
  "logo",
  "portfolio",
  "pan",
  "gst",
  "business_registration",
] as const;

type BusinessAssetKind = (typeof BUSINESS_ASSET_KINDS)[number];

const isBusinessAssetKind = (value: string): value is BusinessAssetKind =>
  (BUSINESS_ASSET_KINDS as readonly string[]).includes(value);

/** Upload logos, portfolio images and verification documents for non-bank services. */
export const uploadServiceProviderAsset = async (req: Request, res: Response) => {
  try {
    const provider = await loadOwnedProvider(req, res);
    if (!provider) return;
    const file = (req as Request & { file?: Express.Multer.File }).file;
    if (!file) return fail(res, 400, "Choose a file to upload");

    const serviceName = cleanText(req.body?.service || req.query?.service || INTERIOR, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");
    if (serviceName === HOME_LOAN) {
      return fail(res, 400, "Use the logo upload for home loan");
    }

    const kind = cleanText(req.body?.kind || req.query?.kind || "", 40);
    if (!isBusinessAssetKind(kind)) {
      return fail(res, 400, "Select what this file is for");
    }

    const ensured = ensureEntry(provider.services, serviceName);
    if ("error" in ensured && ensured.error) return fail(res, 409, ensured.error);
    const privateDocument = kind !== "logo" && kind !== "portfolio";
    const extension = (file.originalname.split(".").pop() || "bin")
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .slice(0, 5) || "bin";
    const uploaded = await uploadToS3({
      buffer: file.buffer,
      key: `service-providers/${provider._id}/${serviceName}/${kind}-${randomUUID()}.${extension}`,
      mimetype: file.mimetype,
      allowPublicRead: !privateDocument,
    });

    const details = asDetails(ensured.entry.details);
    const fileMeta = {
      url: uploaded.url,
      key: uploaded.key,
      name: file.originalname,
      mimeType: file.mimetype,
    };

    if (kind === "logo") {
      details.logo = fileMeta;
    } else if (kind === "portfolio") {
      const list = Array.isArray(details.portfolio) ? [...details.portfolio] : [];
      list.push(fileMeta);
      details.portfolio = list;
    } else {
      const documents = asDetails(details.documents);
      documents[kind] = fileMeta;
      details.documents = documents;
    }

    ensured.entry.details = details;
    provider.markModified("services");
    await provider.save();

    return res.status(200).json({
      message: "File saved",
      kind,
      file: fileMeta,
      provider: publicProvider(provider),
    });
  } catch (error: any) {
    console.error("service provider asset upload failed:", error);
    return fail(res, 500, error?.message || "Unable to save the file");
  }
};

const homeLoanReady = (entry?: IServiceProviderEntry) => {
  if (!entry?.bank?.name || !entry.bank.type || !entry.bank.address || !entry.bank.pincode) {
    return "Add the bank details";
  }
  if (!entry.representative?.name || !entry.representative.email || !entry.representative.phone) {
    return "Add the representative";
  }
  const loan = entry.loanProduct;
  if (
    loan?.minAmount == null ||
    loan.maxAmount == null ||
    loan.minInterestRate == null ||
    loan.maxInterestRate == null ||
    !loan.tenure ||
    !loan.processingFee
  ) {
    return "Add the loan offer";
  }
  return null;
};

const hasFileMeta = (value: unknown) => {
  if (!value || typeof value !== "object") return false;
  return Boolean((value as { url?: string }).url);
};

const businessApplicationReady = (entry?: IServiceProviderEntry) => {
  const details = asDetails(entry?.details);
  if (!String(details.yearEstablished || "").trim()) {
    return "Add the year of establishment";
  }
  if (!hasFileMeta(details.logo)) return "Add the company logo";
  if (!String(details.serviceLocation || "").trim()) return "Add the service location";
  const portfolio = Array.isArray(details.portfolio) ? details.portfolio : [];
  if (!portfolio.length) return "Add at least one project portfolio image";
  const documents = asDetails(details.documents);
  if (!hasFileMeta(documents.pan)) return "Upload the PAN document";
  if (!hasFileMeta(documents.gst)) return "Upload the GST document";
  if (!hasFileMeta(documents.business_registration)) {
    return "Upload the business registration document";
  }
  return null;
};

export const submitServiceProvider = async (req: Request, res: Response) => {
  try {
    const provider = await loadOwnedProvider(req, res);
    if (!provider) return;
    if (!provider.phoneVerified) return fail(res, 400, "Verify the phone number first");

    const serviceName = cleanText(req.body?.service || HOME_LOAN, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");
    if (serviceName !== HOME_LOAN && serviceName !== INTERIOR && serviceName !== CONSTRUCTION) {
      return fail(res, 400, "This service is not open for registration yet");
    }

    const entry = provider.services.find((item) => item.service === serviceName);
    if (serviceName === CONSTRUCTION) {
      const details = asDetails(entry?.details);
      if (cleanText(details.companyName, 80).length < 3) {
        return fail(res, 400, "Enter the business / company name");
      }
      const year = cleanText(details.yearEstablished, 16);
      if (!/^\d{4}$/.test(year) || Number(year) < 1900 || Number(year) > new Date().getFullYear()) {
        return fail(res, 400, "Enter a valid year of establishment");
      }
    }
    const missing =
      serviceName === HOME_LOAN ? homeLoanReady(entry) : businessApplicationReady(entry);
    if (missing) return fail(res, 400, missing);
    if (entry!.status === "approved") return fail(res, 409, "This service is already approved");

    entry!.status = "submitted";
    entry!.currentStep = 5;
    entry!.rejectionReason = null;
    provider.markModified("services");
    await provider.save();

    return res.status(200).json({
      message: "Application submitted",
      provider: publicProvider(provider),
    });
  } catch (error) {
    console.error("service provider submit failed:", error);
    return fail(res, 500, "Unable to submit the application");
  }
};

/** Super Admin — activate / deactivate a service provider (login blocked when inactive). */
export const adminSetServiceProviderActive = async (req: AuthRequest, res: Response) => {
  try {
    const id = cleanText(req.params?.id, 40);
    const { isActive } = req.body as { isActive?: boolean };
    if (!mongoose.Types.ObjectId.isValid(id)) return fail(res, 400, "Invalid provider id");
    if (typeof isActive !== "boolean") return fail(res, 400, "isActive must be a boolean");

    const provider = await ServiceProvider.findById(id);
    if (!provider) return fail(res, 404, "Provider not found");

    provider.isActive = isActive;
    await provider.save();

    return res.status(200).json({
      success: true,
      provider: {
        id: String(provider._id),
        fullName: provider.profile?.fullName || "",
        phone: provider.phone,
        isActive: provider.isActive !== false,
      },
      message: isActive ? "Provider activated" : "Provider deactivated",
    });
  } catch (error: any) {
    console.error("adminSetServiceProviderActive error", error);
    return fail(res, 500, "Failed to update provider status");
  }
};

/** Remove a provider from the selected service and retain a deletion record. */
export const adminDeleteServiceProvider = async (req: AuthRequest, res: Response) => {
  try {
    const id = cleanText(req.params?.id, 40);
    const reason = cleanText(req.body?.reason, 200);
    const serviceName = cleanText(req.body?.service || HOME_LOAN, 40);
    if (!mongoose.Types.ObjectId.isValid(id)) return fail(res, 400, "Invalid provider id");
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const deleted = await mongoose.connection.transaction(async (session) => {
      const provider = await ServiceProvider.findOne({ _id: id, "services.service": serviceName }).session(session);
      if (!provider) return null;
      const entry = provider.services.find((item) => item.service === serviceName);
      const name = cleanText(asDetails(entry?.details).companyName, 100) || provider.profile?.fullName || "Provider";
      await DeletedServiceProvider.create([{
        providerId: provider._id,
        name,
        email: provider.profile?.email || null,
        phone: provider.phone || null,
        bankName: entry?.bank?.name || null,
        service: serviceName,
        deletedAt: new Date(),
        deletionReason: reason || "Deleted by Super Admin",
      }], { session });

      if (provider.services.length === 1) {
        await ServiceProvider.deleteOne({ _id: id }, { session });
      } else {
        await ServiceProvider.updateOne({ _id: id }, { $pull: { services: { service: serviceName } } }, { session });
      }
      return { id, name };
    });
    if (!deleted) return fail(res, 404, "Provider not found for this service");

    return res.status(200).json({
      success: true,
      deletedProvider: deleted,
      message: `${deleted.name} removed from this service`,
    });
  } catch (error: any) {
    console.error("adminDeleteServiceProvider error", error);
    return fail(res, 500, "Failed to delete provider");
  }
};

/** Super Admin — list tombstones from deletedServiceProviders. */
export const listDeletedServiceProviders = async (req: AuthRequest, res: Response) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 20));
    const q = String(req.query.q || req.query.search || "").trim();
    const serviceName = cleanText(req.query?.service || HOME_LOAN, 40);

    if (!isService(serviceName)) return fail(res, 400, "Select a service");
    const filter: Record<string, unknown> = { service: serviceName };
    if (q) {
      const rx = new RegExp(escapeRegex(q), "i");
      filter.$or = [{ name: rx }, { email: rx }, { phone: rx }, { bankName: rx }];
    }

    const [rows, total] = await Promise.all([
      DeletedServiceProvider.find(filter)
        .sort({ deletedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      DeletedServiceProvider.countDocuments(filter),
    ]);

    return res.status(200).json({
      data: rows.map((row) => ({
        _id: String(row._id),
        providerId: String(row.providerId),
        name: row.name,
        email: row.email || null,
        phone: row.phone || null,
        bankName: row.bankName || null,
        service: row.service || HOME_LOAN,
        deletedAt: row.deletedAt || row.createdAt || null,
        deletionReason: row.deletionReason || null,
      })),
      meta: {
        page,
        limit,
        total,
        pages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error: any) {
    console.error("listDeletedServiceProviders error", error);
    return fail(res, 500, "Failed to load deleted providers");
  }
};

/** Super Admin — permanently remove one deleted-provider tombstone. */
export const purgeDeletedServiceProvider = async (req: AuthRequest, res: Response) => {
  try {
    const id = cleanText(req.params?.id, 40);
    const serviceName = cleanText(req.query?.service || HOME_LOAN, 40);
    if (!mongoose.Types.ObjectId.isValid(id)) return fail(res, 400, "Invalid deleted record id");
    if (!isService(serviceName)) return fail(res, 400, "Select a service");

    const row = await DeletedServiceProvider.findOneAndDelete({ _id: id, service: serviceName }).lean();
    if (!row) return fail(res, 404, "Deleted provider record not found");

    return res.status(200).json({
      success: true,
      deleted: {
        id: String(row._id),
        name: row.name || "Provider",
      },
      message: `${row.name || "Provider"} record permanently removed`,
    });
  } catch (error: any) {
    console.error("purgeDeletedServiceProvider error", error);
    return fail(res, 500, "Failed to permanently delete this record");
  }
};

/** Permanently remove deletion records for the selected service. */
export const purgeAllDeletedServiceProviders = async (req: AuthRequest, res: Response) => {
  try {
    const serviceName = cleanText(req.query?.service || req.body?.service || HOME_LOAN, 40);
    if (!isService(serviceName)) return fail(res, 400, "Select a service");
    const result = await DeletedServiceProvider.deleteMany({ service: serviceName });
    const removed = Number(result.deletedCount) || 0;

    return res.status(200).json({
      success: true,
      removed,
      message:
        removed === 0
          ? "No deleted provider records to remove"
          : `${removed} deleted provider record${removed === 1 ? "" : "s"} permanently removed`,
    });
  } catch (error: any) {
    console.error("purgeAllDeletedServiceProviders error", error);
    return fail(res, 500, "Failed to permanently delete all records");
  }
};

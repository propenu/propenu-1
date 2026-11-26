import mongoose, { Document, Model, Schema, Types } from "mongoose";

export const SERVICE_PROVIDER_SERVICES = [
  "home_loan",
  "construction",
  "interior",
  "home_care",
] as const;

export const BANK_TYPES = [
  "Public Sector Bank",
  "Private Sector Bank",
  "Small Finance Bank",
  "Regional Rural Bank",
  "Cooperative Bank",
  "Other RBI-regulated bank category",
] as const;

export type ServiceProviderService = (typeof SERVICE_PROVIDER_SERVICES)[number];

export type ServiceProviderStatus =
  | "draft"
  | "submitted"
  | "under_review"
  | "approved"
  | "rejected";

export interface IServiceProviderProfile {
  fullName: string;
  email: string;
  address: string;
  state: string;
  city: string;
  pincode: string;
}

export interface IServiceProviderEntry {
  service: ServiceProviderService;
  status: ServiceProviderStatus;
  currentStep: number;
  bank?: {
    name?: string;
    type?: (typeof BANK_TYPES)[number] | string;
    website?: string;
    address?: string;
    state?: string;
    city?: string;
    pincode?: string;
    logo?: { url?: string; key?: string } | null;
  };
  representative?: {
    name?: string;
    designation?: string;
    email?: string;
    phone?: string;
  };
  loanProduct?: {
    minAmount?: number;
    maxAmount?: number;
    minInterestRate?: number;
    maxInterestRate?: number;
    tenure?: string;
    processingFee?: string;
  };
  /** Later service fields (construction, interior, home care) land here. */
  details?: Record<string, unknown>;
  assignedTo?: Types.ObjectId | null;
  reviewedBy?: Types.ObjectId | null;
  reviewedAt?: Date | null;
  rejectionReason?: string | null;
}

export interface IServiceProviderDocument extends Document {
  phone: string;
  phoneVerified: boolean;
  phoneVerifiedAt?: Date | null;
  emailVerified?: boolean;
  emailVerifiedAt?: Date | null;
  /** Super Admin deactivate blocks provider login when false. */
  isActive?: boolean;
  profile: IServiceProviderProfile;
  services: IServiceProviderEntry[];
  documentApprovals?: Record<string, unknown>;
  createdAt: Date;
  updatedAt: Date;
}

const logoSchema = new Schema(
  {
    url: { type: String, trim: true, default: "" },
    key: { type: String, trim: true, default: "" },
  },
  { _id: false },
);

const serviceEntrySchema = new Schema(
  {
    service: {
      type: String,
      enum: SERVICE_PROVIDER_SERVICES,
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "submitted", "under_review", "approved", "rejected"],
      default: "draft",
    },
    currentStep: { type: Number, min: 1, max: 5, default: 1 },
    bank: {
      name: { type: String, trim: true, maxlength: 120, default: "" },
      type: { type: String, trim: true, maxlength: 80, default: "" },
      website: { type: String, trim: true, maxlength: 300, default: "" },
      address: { type: String, trim: true, maxlength: 200, default: "" },
      state: { type: String, trim: true, maxlength: 60, default: "" },
      city: { type: String, trim: true, maxlength: 60, default: "" },
      pincode: { type: String, trim: true, maxlength: 6, default: "" },
      logo: { type: logoSchema, default: null },
    },
    representative: {
      name: { type: String, trim: true, maxlength: 80, default: "" },
      designation: { type: String, trim: true, maxlength: 80, default: "" },
      email: { type: String, trim: true, lowercase: true, maxlength: 120, default: "" },
      phone: { type: String, trim: true, maxlength: 16, default: "" },
    },
    loanProduct: {
      minAmount: { type: Number, min: 0, default: undefined },
      maxAmount: { type: Number, min: 0, default: undefined },
      minInterestRate: { type: Number, min: 0, max: 100, default: undefined },
      maxInterestRate: { type: Number, min: 0, max: 100, default: undefined },
      tenure: { type: String, trim: true, maxlength: 80, default: "" },
      processingFee: { type: String, trim: true, maxlength: 160, default: "" },
    },
    details: { type: Schema.Types.Mixed, default: undefined },
    assignedTo: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
    rejectionReason: { type: String, trim: true, maxlength: 500, default: null },
  },
  { _id: false },
);

const serviceProviderSchema = new Schema<IServiceProviderDocument>(
  {
    phone: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      match: /^\+91[6-9]\d{9}$/,
    },
    phoneVerified: { type: Boolean, default: false },
    phoneVerifiedAt: { type: Date, default: null },
    emailVerified: { type: Boolean, default: false },
    emailVerifiedAt: { type: Date, default: null },
    isActive: { type: Boolean, default: true, index: true },
    profile: {
      fullName: { type: String, required: true, trim: true, minlength: 3, maxlength: 80 },
      email: { type: String, required: true, trim: true, lowercase: true, maxlength: 120 },
      address: { type: String, required: true, trim: true, maxlength: 200 },
      state: { type: String, required: true, trim: true, maxlength: 60 },
      city: { type: String, required: true, trim: true, maxlength: 60 },
      pincode: { type: String, required: true, trim: true, match: /^\d{6}$/ },
    },
    services: { type: [serviceEntrySchema], default: [] },
    documentApprovals: { type: Schema.Types.Mixed, select: false },
  },
  {
    collection: "serviceProviders",
    timestamps: true,
  },
);

serviceProviderSchema.index({ "services.service": 1, "services.status": 1 });
serviceProviderSchema.index({ "services.service": 1, updatedAt: -1 });

const ServiceProvider: Model<IServiceProviderDocument> =
  (mongoose.models.ServiceProvider as Model<IServiceProviderDocument>) ||
  mongoose.model<IServiceProviderDocument>("ServiceProvider", serviceProviderSchema);

export default ServiceProvider;

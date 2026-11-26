import mongoose, { Types } from "mongoose";

export interface IDeletedServiceProvider extends mongoose.Document {
  providerId: Types.ObjectId;
  name: string;
  email?: string | null;
  phone?: string | null;
  bankName?: string | null;
  service?: string | null;
  deletedAt: Date;
  deletionReason?: string | null;
}

const deletedServiceProviderSchema = new mongoose.Schema(
  {
    providerId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: null,
      index: true,
    },
    phone: {
      type: String,
      trim: true,
      default: null,
      index: true,
    },
    bankName: {
      type: String,
      trim: true,
      default: null,
      maxlength: 120,
    },
    service: {
      type: String,
      trim: true,
      default: "home_loan",
      maxlength: 40,
    },
    deletedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
    deletionReason: {
      type: String,
      trim: true,
      maxlength: 200,
      default: null,
    },
  },
  {
    timestamps: true,
    collection: "deletedServiceProviders",
  },
);

const DeletedServiceProvider = mongoose.model(
  "DeletedServiceProvider",
  deletedServiceProviderSchema,
);

export default DeletedServiceProvider;

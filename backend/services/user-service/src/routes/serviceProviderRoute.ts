import { Router } from "express";
import multer, { FileFilterCallback } from "multer";
import { Request } from "express";
import { authMiddleware } from "../middlewares/authMiddleware";
import { requirePermission } from "../middlewares/requirePermission";
import {
  adminDeleteServiceProvider,
  adminSetServiceProviderActive,
  approveAdminServiceProviderDocument,
  getAdminServiceProvider,
  getServiceProvider,
  listAdminServiceProviders,
  listDeletedServiceProviders,
  listPublicServiceProviders,
  openAdminServiceProviderDocument,
  purgeAllDeletedServiceProviders,
  purgeDeletedServiceProvider,
  checkServiceProviderEmail,
  confirmServiceProviderContact,
  requestServiceProviderLoginOtp,
  requestServiceProviderOtp,
  saveServiceProviderStep,
  submitServiceProvider,
  uploadServiceProviderAsset,
  uploadServiceProviderLogo,
  verifyServiceProviderLoginOtp,
  verifyServiceProviderOtp,
} from "../controller/serviceProviderController";
import { superAdminOnly } from "../middlewares/superAdminOnly";

const router = Router();
const canViewProviders = requirePermission(
  ["user:view", "dashboard:view", "team:view"],
  [
    "customer_care",
    "customer_care_executive",
    "customer_care_executives",
    "customer_support_head",
    "customer_support_team_lead",
  ],
);

const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const name = file.originalname.toLowerCase();
    const allowed =
      file.mimetype === "image/png" ||
      file.mimetype === "image/jpeg" ||
      file.mimetype === "image/svg+xml" ||
      file.mimetype === "image/webp" ||
      /\.(png|jpe?g|svg|webp)$/.test(name);
    if (allowed) cb(null, true);
    else cb(new Error("Choose a PNG, JPG, or SVG up to 2 MB"));
  },
});

const assetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const name = file.originalname.toLowerCase();
    const allowed =
      file.mimetype === "image/png" ||
      file.mimetype === "image/jpeg" ||
      file.mimetype === "image/svg+xml" ||
      file.mimetype === "image/webp" ||
      file.mimetype === "application/pdf" ||
      /\.(png|jpe?g|svg|webp|pdf)$/.test(name);
    if (allowed) cb(null, true);
    else cb(new Error("Choose a PNG, JPG, SVG, WEBP, or PDF up to 5 MB"));
  },
});

router.get("/", listPublicServiceProviders);
router.get(
  "/admin",
  authMiddleware,
  canViewProviders,
  listAdminServiceProviders,
);
router.get(
  "/admin/deleted",
  authMiddleware,
  superAdminOnly,
  listDeletedServiceProviders,
);
router.delete(
  "/admin/deleted",
  authMiddleware,
  superAdminOnly,
  purgeAllDeletedServiceProviders,
);
router.delete(
  "/admin/deleted/:id",
  authMiddleware,
  superAdminOnly,
  purgeDeletedServiceProvider,
);
router.get(
  "/admin/:id",
  authMiddleware,
  canViewProviders,
  getAdminServiceProvider,
);
router.get(
  "/admin/:id/documents/:kind/preview",
  authMiddleware,
  canViewProviders,
  openAdminServiceProviderDocument,
);
router.patch(
  "/admin/:id/documents/:kind/approve",
  authMiddleware,
  requirePermission(["kyc:approve", "kyc:verify"]),
  approveAdminServiceProviderDocument,
);
router.patch(
  "/admin/:id/status",
  authMiddleware,
  superAdminOnly,
  adminSetServiceProviderActive,
);
router.delete(
  "/admin/:id",
  authMiddleware,
  superAdminOnly,
  adminDeleteServiceProvider,
);
router.post("/email/check", checkServiceProviderEmail);
router.post("/otp/request", requestServiceProviderOtp);
router.post("/otp/verify", verifyServiceProviderOtp);
router.post("/otp/confirm", confirmServiceProviderContact);
router.post("/login/otp/request", requestServiceProviderLoginOtp);
router.post("/login/otp/verify", verifyServiceProviderLoginOtp);
router.get("/:id", getServiceProvider);
router.patch("/:id", saveServiceProviderStep);
router.post("/:id/submit", submitServiceProvider);
router.post("/:id/logo", (req, res, next) => {
  logoUpload.single("logo")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message || "Choose a PNG, JPG, or SVG up to 2 MB",
      });
    }
    return next();
  });
}, uploadServiceProviderLogo);
router.post("/:id/assets", (req, res, next) => {
  assetUpload.single("file")(req, res, (error) => {
    if (error) {
      return res.status(400).json({
        message: error.message || "Choose a PNG, JPG, SVG, WEBP, or PDF up to 5 MB",
      });
    }
    return next();
  });
}, uploadServiceProviderAsset);

export default router;

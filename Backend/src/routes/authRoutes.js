import express from "express";
import * as authController from "../controllers/authController.js";
import { protect } from "../middlewares/authMiddleware.js";
import upload from "../middlewares/uploadMiddleware.js";
import { issueCsrfToken, requireCsrfProtection } from "../utils/csrf.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { authLimiter, refreshLimiter, uploadLimiter } from "../middlewares/rateLimiters.js";
import { verifyTurnstileToken } from "../middlewares/turnstileMiddleware.js";
import {
    acceptInviteSchema,
    disableMfaSchema,
    enableMfaSchema,
    loginSchema,
    registerSchema,
    updateProfileSchema,
    validateInviteSchema,
    verifyMfaSchema,
} from "../validations/authValidation.js";

const router = express.Router();

// Auth Routes
router.get("/csrf-token", issueCsrfToken);

router.post("/register", authLimiter, requireCsrfProtection, validateRequest(registerSchema), verifyTurnstileToken, authController.registerUser);

router.post("/login", authLimiter, requireCsrfProtection, validateRequest(loginSchema), verifyTurnstileToken, authController.loginUser);

router.post("/mfa/verify", authLimiter, requireCsrfProtection, validateRequest(verifyMfaSchema), authController.verifyMfaLogin);

router.post("/validate-invite", authLimiter, requireCsrfProtection, validateRequest(validateInviteSchema), authController.validateInvite);

router.post("/accept-invite", authLimiter, requireCsrfProtection, validateRequest(acceptInviteSchema), authController.acceptInvite);

router.post("/mfa/setup", authLimiter, protect, requireCsrfProtection, authController.setupMfa);

router.post("/mfa/enable", authLimiter, protect, requireCsrfProtection, validateRequest(enableMfaSchema), authController.enableMfa);

router.post("/mfa/disable", authLimiter, protect, requireCsrfProtection, validateRequest(disableMfaSchema), authController.disableMfa);

router.post("/logout", requireCsrfProtection, authController.logoutUser);

router.post("/refresh-token", refreshLimiter, requireCsrfProtection, authController.refreshToken);

router
    .route("/profile")
    .get(protect, authController.getUserProfile)
    .patch(protect, requireCsrfProtection, validateRequest(updateProfileSchema), authController.updateUserProfile);

router.post(
    "/upload-image",
    uploadLimiter,
    protect,
    requireCsrfProtection,
    upload.single("image"),
    authController.uploadImage
);

router
    .route("/image/profile-pictures/:filename")
    .get(protect, authController.getImageUrl)
    .delete(protect, requireCsrfProtection, authController.deleteImage);

router.get("/image-file/profile-pictures/:filename", protect, authController.getImageFile);

export default router;

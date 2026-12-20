import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { requireCsrfProtection } from "../utils/csrf.js";
import * as notificationController from "../controllers/notificationController.js";
import {
    getNotificationsQuerySchema,
    notificationIdParamSchema,
} from "../validations/notificationValidation.js";

const router = express.Router();

router.get("/", protect, validateRequest(getNotificationsQuerySchema), notificationController.getNotifications);
router.get("/stream", protect, notificationController.streamNotifications);
router.patch("/read-all", protect, requireCsrfProtection, notificationController.markAllAsRead);
router.patch("/:id/read", protect, requireCsrfProtection, validateRequest(notificationIdParamSchema), notificationController.markAsRead);
router.delete("/:id", protect, requireCsrfProtection, validateRequest(notificationIdParamSchema), notificationController.deleteNotification);

export default router;

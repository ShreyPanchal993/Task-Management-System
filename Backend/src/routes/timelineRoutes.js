import express from "express";
import { protect } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { requireCsrfProtection } from "../utils/csrf.js";
import * as timelineController from "../controllers/timelineController.js";
import {
    createBifurcationSchema,
    getTimelineQuerySchema,
    timelineIdParamSchema,
    updateBifurcationSchema,
} from "../validations/timelineValidation.js";

const router = express.Router();

router.get("/", protect, validateRequest(getTimelineQuerySchema), timelineController.getTimeline);
router.post("/", protect, requireCsrfProtection, validateRequest(createBifurcationSchema), timelineController.createBifurcation);
router.put("/:id", protect, requireCsrfProtection, validateRequest({ ...timelineIdParamSchema, ...updateBifurcationSchema }), timelineController.updateBifurcation);
router.delete("/:id", protect, requireCsrfProtection, validateRequest(timelineIdParamSchema), timelineController.deleteBifurcation);

export default router;

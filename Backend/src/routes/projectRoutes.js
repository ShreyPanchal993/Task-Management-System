import express from "express";
import { protect, adminOnly } from "../middlewares/authMiddleware.js";
import { validateRequest } from "../middlewares/validateRequest.js";
import { requireCsrfProtection } from "../utils/csrf.js";
import * as projectController from "../controllers/projectController.js";
import {
    createProjectSchema,
    projectIdParamSchema,
    updateProjectMembersSchema,
    updateProjectSchema,
} from "../validations/projectValidation.js";

const router = express.Router();

router.get("/", protect, projectController.getProjects);
router.post("/", protect, adminOnly, requireCsrfProtection, validateRequest(createProjectSchema), projectController.createProject);
router.get("/:id", protect, validateRequest(projectIdParamSchema), projectController.getProjectById);
router.patch("/:id", protect, adminOnly, requireCsrfProtection, validateRequest(updateProjectSchema), projectController.updateProject);
router.patch("/:id/members", protect, adminOnly, requireCsrfProtection, validateRequest(updateProjectMembersSchema), projectController.updateProjectMembers);
router.delete("/:id", protect, adminOnly, requireCsrfProtection, validateRequest(projectIdParamSchema), projectController.deleteProject);

export default router;

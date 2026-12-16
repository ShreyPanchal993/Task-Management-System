import Joi from "joi";
import { objectIdSchema } from "../middlewares/validateRequest.js";

const BIFURCATION_STATUSES = ["Planned", "In Progress", "Blocked", "Done"];

export const timelineIdParamSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
};

export const getTimelineQuerySchema = {
    query: Joi.object({
        startDate: Joi.date().iso().optional(),
        endDate: Joi.date().iso().optional(),
        memberId: objectIdSchema.empty("").optional(),
        taskId: objectIdSchema.empty("").optional(),
        status: Joi.string()
            .trim()
            .valid(...BIFURCATION_STATUSES)
            .empty("")
            .optional(),
    }),
};

export const createBifurcationSchema = {
    body: Joi.object({
        taskId: objectIdSchema.required(),
        memberId: objectIdSchema.empty("").optional(),
        title: Joi.string().trim().min(2).max(160).required(),
        notes: Joi.string().trim().max(500).allow("").optional(),
        startDate: Joi.date().iso().required(),
        endDate: Joi.date().iso().min(Joi.ref("startDate")).required(),
        plannedHours: Joi.number().min(0.5).max(100).optional(),
        status: Joi.string().valid(...BIFURCATION_STATUSES).optional(),
    }),
};

export const updateBifurcationSchema = {
    body: Joi.object({
        taskId: objectIdSchema.optional(),
        memberId: objectIdSchema.empty("").optional(),
        title: Joi.string().trim().min(2).max(160).optional(),
        notes: Joi.string().trim().max(500).allow("").optional(),
        startDate: Joi.date().iso().optional(),
        endDate: Joi.date().iso().optional(),
        plannedHours: Joi.number().min(0.5).max(100).optional(),
        status: Joi.string().valid(...BIFURCATION_STATUSES).optional(),
    }).min(1),
};

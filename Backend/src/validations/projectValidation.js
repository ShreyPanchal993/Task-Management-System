import Joi from "joi";
import { objectIdSchema } from "../middlewares/validateRequest.js";

const PROJECT_STATUSES = ["Active", "On Hold", "Completed", "Archived"];

export const projectIdParamSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
};

export const createProjectSchema = {
    body: Joi.object({
        name: Joi.string().trim().min(2).max(120).required(),
        description: Joi.string().trim().max(1000).allow("").optional(),
        status: Joi.string().valid(...PROJECT_STATUSES).default("Active"),
        admins: Joi.array().items(objectIdSchema).optional(),
        members: Joi.array().items(objectIdSchema).optional(),
        startDate: Joi.date().iso().allow(null).optional(),
        endDate: Joi.date().iso().allow(null).optional(),
    }).custom((value, helpers) => {
        if (value.startDate && value.endDate && new Date(value.endDate) < new Date(value.startDate)) {
            return helpers.message("endDate must be on or after startDate");
        }
        return value;
    }),
};

export const updateProjectSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
    body: Joi.object({
        name: Joi.string().trim().min(2).max(120).optional(),
        description: Joi.string().trim().max(1000).allow("").optional(),
        status: Joi.string().valid(...PROJECT_STATUSES).optional(),
        admins: Joi.array().items(objectIdSchema).optional(),
        members: Joi.array().items(objectIdSchema).optional(),
        startDate: Joi.date().iso().allow(null).optional(),
        endDate: Joi.date().iso().allow(null).optional(),
    })
        .min(1)
        .custom((value, helpers) => {
            if (value.startDate && value.endDate && new Date(value.endDate) < new Date(value.startDate)) {
                return helpers.message("endDate must be on or after startDate");
            }
            return value;
        }),
};

export const updateProjectMembersSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
    body: Joi.object({
        members: Joi.array().items(objectIdSchema).required(),
        admins: Joi.array().items(objectIdSchema).optional(),
    }),
};

import Joi from "joi";
import { objectIdSchema } from "../middlewares/validateRequest.js";

export const userIdParamSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
};

export const updateUserRoleSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
    body: Joi.object({
        role: Joi.string().valid("admin", "member").required(),
    }),
};

export const inviteUserSchema = {
    body: Joi.object({
        name: Joi.string().trim().min(2).max(100).required(),
        email: Joi.string().trim().email().max(255).required(),
        role: Joi.string().valid("admin", "member").default("member"),
    }),
};

import Joi from "joi";
import { objectIdSchema } from "../middlewares/validateRequest.js";

export const notificationIdParamSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
};

export const getNotificationsQuerySchema = {
    query: Joi.object({
        unreadOnly: Joi.boolean().optional(),
        limit: Joi.number().integer().min(1).max(50).optional(),
    }),
};

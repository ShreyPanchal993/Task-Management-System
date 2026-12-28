import Joi from "joi";
import { objectIdSchema } from "../middlewares/validateRequest.js";

const todoItemSchema = Joi.alternatives().try(
    Joi.string().trim().min(1).max(300),
    Joi.object({
        text: Joi.string().trim().min(1).max(300).required(),
        completed: Joi.boolean().optional(),
    })
);

const attachmentSchema = Joi.string().trim().uri({ scheme: ["http", "https"] });
const estimatedHoursSchema = Joi.number().min(0.5).max(500).allow(null);

export const taskIdParamSchema = {
    params: Joi.object({
        id: objectIdSchema.required(),
    }),
};

export const getTasksQuerySchema = {
    query: Joi.object({
        status: Joi.string()
            .trim()
            .valid("Pending", "In Progress", "Blocked", "Completed")
            .empty("")
            .optional(),
        assignedTo: objectIdSchema.optional(),
        project: objectIdSchema.optional(),
    }),
};

export const createTaskSchema = {
    body: Joi.object({
        title: Joi.string().trim().min(3).max(200).required(),
        description: Joi.string().trim().max(2000).allow("").optional(),
        priority: Joi.string().valid("Low", "Medium", "High").required(),
        project: objectIdSchema.required(),
        startDate: Joi.date().iso().allow(null).optional(),
        dueDate: Joi.date().iso().required(),
        estimatedHours: estimatedHoursSchema.optional(),
        assignedTo: Joi.array().items(objectIdSchema).min(1).required(),
        attachments: Joi.array().items(attachmentSchema).max(10).optional(),
        todoChecklist: Joi.array().items(todoItemSchema).min(1).required(),
    }).custom((value, helpers) => {
        if (value.startDate && value.dueDate && new Date(value.dueDate) < new Date(value.startDate)) {
            return helpers.message("dueDate must be on or after startDate");
        }
        return value;
    }),
};

export const updateTaskSchema = {
    body: Joi.object({
        title: Joi.string().trim().min(3).max(200).optional(),
        description: Joi.string().trim().max(2000).allow("").optional(),
        priority: Joi.string().valid("Low", "Medium", "High").optional(),
        project: objectIdSchema.optional(),
        startDate: Joi.date().iso().allow(null).optional(),
        dueDate: Joi.date().iso().optional(),
        estimatedHours: estimatedHoursSchema.optional(),
        assignedTo: Joi.array().items(objectIdSchema).min(1).optional(),
        attachments: Joi.array().items(attachmentSchema).max(10).optional(),
        todoChecklist: Joi.array().items(todoItemSchema).min(1).optional(),
    }).min(1),
};

export const updateTaskStatusSchema = {
    body: Joi.object({
        status: Joi.string().valid("Pending", "In Progress", "Blocked", "Completed").required(),
        blockerReason: Joi.string().trim().max(500).allow("").optional(),
    }),
};

export const blockTaskSchema = {
    body: Joi.object({
        blocked: Joi.boolean().required(),
        reason: Joi.string().trim().when("blocked", {
            is: true,
            then: Joi.string().trim().min(3).max(500).required(),
            otherwise: Joi.string().trim().max(500).allow("").optional(),
        }),
    }),
};

export const updateTaskChecklistSchema = {
    body: Joi.object({
        todoChecklist: Joi.array().items(
            Joi.object({
                text: Joi.string().trim().min(1).max(300).required(),
                completed: Joi.boolean().required(),
            })
        ).min(1).required(),
    }),
};

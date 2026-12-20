import Joi from "joi";

const profilePictureSchema = Joi.alternatives().try(
    Joi.string().trim().uri({ scheme: ["http", "https"] }),
    Joi.string().trim().pattern(/^profile-pictures\/[A-Za-z0-9][A-Za-z0-9._-]*$/)
).allow("");

const emailPreferencesSchema = Joi.object({
    assignments: Joi.boolean().optional(),
    blockers: Joi.boolean().optional(),
    dueReminders: Joi.boolean().optional(),
});

export const registerSchema = {
    body: Joi.object({
        name: Joi.string().trim().min(2).max(100).required(),
        email: Joi.string().trim().email().max(255).required(),
        password: Joi.string().min(8).max(128).required(),
        profilePicture: profilePictureSchema.optional(),
        turnstileToken: Joi.string().trim().max(4096).allow("").optional(),
    }),
};

export const loginSchema = {
    body: Joi.object({
        email: Joi.string().trim().email().max(255).required(),
        password: Joi.string().min(1).max(128).required(),
        turnstileToken: Joi.string().trim().max(4096).allow("").optional(),
    }),
};

export const updateProfileSchema = {
    body: Joi.object({
        name: Joi.string().trim().min(2).max(100).optional(),
        email: Joi.string().trim().email().max(255).optional(),
        profilePicture: profilePictureSchema.optional(),
        emailPreferences: emailPreferencesSchema.optional(),
        currentPassword: Joi.string().min(8).max(128).when("newPassword", {
            is: Joi.exist(),
            then: Joi.required(),
            otherwise: Joi.optional(),
        }),
        newPassword: Joi.string().min(8).max(128).optional(),
    }).or("name", "email", "profilePicture", "emailPreferences", "newPassword"),
};

export const enableMfaSchema = {
    body: Joi.object({
        code: Joi.string().trim().pattern(/^\d{6}$/).required().messages({
            "string.pattern.base": "Verification code must be a 6-digit number",
        }),
    }),
};

export const disableMfaSchema = {
    body: Joi.object({
        currentPassword: Joi.string().min(1).max(128).required(),
        code: Joi.string().trim().min(6).max(16).required(),
    }),
};

export const verifyMfaSchema = {
    body: Joi.object({
        mfaToken: Joi.string().trim().min(10).max(2048).required(),
        code: Joi.string().trim().min(6).max(16).required(),
    }),
};

export const validateInviteSchema = {
    body: Joi.object({
        code: Joi.string().trim().min(20).max(2048).required(),
    }),
};

export const acceptInviteSchema = {
    body: Joi.object({
        code: Joi.string().trim().min(20).max(2048).required(),
        password: Joi.string().min(8).max(128).required(),
        name: Joi.string().trim().min(2).max(100).optional(),
    }),
};

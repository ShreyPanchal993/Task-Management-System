import ApiError from "../utils/ApiError.js";
import logger from "../config/logger.js";

const TURNSTILE_VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFY_TIMEOUT_MS = 5000;

export const isTurnstileEnabled = () =>
    Boolean(process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY?.trim());

export const verifyTurnstileSiteToken = async ({ token, remoteIp, secretKey }) => {
    const body = new URLSearchParams({
        secret: secretKey,
        response: token,
    });
    if (remoteIp) {
        body.set("remoteip", remoteIp);
    }

    const response = await fetch(TURNSTILE_VERIFY_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
        signal: AbortSignal.timeout(VERIFY_TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Turnstile verification HTTP ${response.status}`);
    }

    return response.json();
};

export const verifyTurnstileToken = async (req, res, next) => {
    const secretKey = process.env.CLOUDFLARE_TURNSTILE_SECRET_KEY?.trim();

    if (!secretKey) {
        return next();
    }

    const token = typeof req.body?.turnstileToken === "string"
        ? req.body.turnstileToken.trim()
        : "";

    if (!token) {
        const apiError = ApiError.badRequest("Please complete the security verification check.");
        return res.status(apiError.statusCode).json(apiError);
    }

    try {
        const result = await verifyTurnstileSiteToken({
            token,
            remoteIp: req.ip,
            secretKey,
        });

        if (!result?.success) {
            logger.warn("Cloudflare Turnstile verification rejected", {
                method: req.method,
                url: req.originalUrl,
                errorCodes: result?.["error-codes"] || [],
                ip: req.ip,
            });
            const apiError = ApiError.forbidden("Bot verification failed. Please try again.");
            return res.status(apiError.statusCode).json(apiError);
        }

        return next();
    } catch (error) {
        logger.error("Cloudflare Turnstile verification error", {
            method: req.method,
            url: req.originalUrl,
            error: error.message,
            ip: req.ip,
        });
        const apiError = ApiError.forbidden("Unable to verify security check. Please try again.");
        return res.status(apiError.statusCode).json(apiError);
    }
};

import nodemailer from "nodemailer";
import logger from "../config/logger.js";
import {
    escapeHtml,
    renderBlockerFlaggedEmail,
    renderBlockerResolvedEmail,
    renderDueSoonReminderEmail,
    renderMemberInviteEmail,
    renderTaskAssignedEmail,
} from "../templates/emailTemplates.js";

let cachedTransporter = null;
let cachedConfigSignature = "";
let overrideTransporter = null;

export { escapeHtml };

const getSmtpConfig = () => {
    const host = (process.env.GOOGLE_SMTP_HOST || "smtp.gmail.com").trim();
    const port = Number(process.env.GOOGLE_SMTP_PORT) || 465;
    const user = (process.env.GOOGLE_SMTP_USERNAME || "").trim();
    const pass = process.env.GOOGLE_SMTP_PASSWORD || "";
    const from = (process.env.EMAIL_FROM || user).trim();

    return { host, port, user, pass, from };
};

export const isSmtpConfigured = () => {
    const { host, user, pass } = getSmtpConfig();
    return Boolean(host && user && pass);
};

const getClientBaseUrl = () => {
    const raw = (process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")[0]
        .trim()
        .replace(/\/+$/, "");
    return raw || "http://localhost:5173";
};

const buildTaskUrl = (taskId) => `${getClientBaseUrl()}/user/task-details/${taskId}`;

const getTransporter = () => {
    if (overrideTransporter) {
        return overrideTransporter;
    }

    if (!isSmtpConfigured()) {
        return null;
    }

    const { host, port, user, pass } = getSmtpConfig();
    const signature = `${host}:${port}:${user}`;

    if (!cachedTransporter || cachedConfigSignature !== signature) {
        cachedTransporter = nodemailer.createTransport({
            host,
            port,
            secure: port === 465,
            auth: { user, pass },
        });
        cachedConfigSignature = signature;
    }

    return cachedTransporter;
};

export const setEmailTransporter = (transporter) => {
    overrideTransporter = transporter;
};

export const resetEmailTransporter = () => {
    overrideTransporter = null;
    cachedTransporter = null;
    cachedConfigSignature = "";
};

const sendMail = async ({ to, subject, text, html }) => {
    const transporter = getTransporter();
    if (!transporter) {
        return { skipped: true, reason: "SMTP not configured" };
    }

    const { from } = getSmtpConfig();
    if (!to || !from) {
        return { skipped: true, reason: "Missing recipient or sender" };
    }

    return transporter.sendMail({
        from,
        to,
        subject,
        text,
        html,
    });
};

export const sendTaskAssignedEmail = async ({ recipient, task, assignedByName }) => {
    if (!recipient?.email) return { skipped: true };

    const content = renderTaskAssignedEmail({
        recipient,
        task,
        assignedByName,
        taskUrl: buildTaskUrl(task._id),
    });

    return sendMail({ to: recipient.email, ...content });
};

export const sendBlockerFlaggedEmail = async ({ recipient, task, flaggedByName }) => {
    if (!recipient?.email) return { skipped: true };

    const content = renderBlockerFlaggedEmail({
        recipient,
        task,
        flaggedByName,
        taskUrl: buildTaskUrl(task._id),
    });

    return sendMail({ to: recipient.email, ...content });
};

export const sendBlockerResolvedEmail = async ({ recipient, task, resolvedByName }) => {
    if (!recipient?.email) return { skipped: true };

    const content = renderBlockerResolvedEmail({
        recipient,
        task,
        resolvedByName,
        taskUrl: buildTaskUrl(task._id),
    });

    return sendMail({ to: recipient.email, ...content });
};

export const sendDueSoonReminderEmail = async ({ recipient, task }) => {
    if (!recipient?.email) return { skipped: true };

    const content = renderDueSoonReminderEmail({
        recipient,
        task,
        taskUrl: buildTaskUrl(task._id),
    });

    return sendMail({ to: recipient.email, ...content });
};

export const sendMemberInviteEmail = async ({
    recipient,
    inviterName,
    role,
    inviteCode,
    expiresInHours = 24,
}) => {
    if (!recipient?.email) return { skipped: true };

    const acceptUrl = `${getClientBaseUrl()}/accept-invite#code=${encodeURIComponent(inviteCode)}`;
    const content = renderMemberInviteEmail({
        inviteeName: recipient.name,
        inviterName,
        role,
        inviteCode,
        acceptUrl,
        expiresInHours,
    });

    return sendMail({ to: recipient.email, ...content });
};

/**
 * Fires email notifications asynchronously without failing the caller on SMTP errors.
 */
export const dispatchNotificationsNonBlocking = async (promises = [], context = "email") => {
    if (!Array.isArray(promises) || promises.length === 0) return;

    const results = await Promise.allSettled(promises);
    results.forEach((result) => {
        if (result.status === "rejected") {
            logger.warn(`Non-blocking ${context} notification failed`, {
                error: result.reason?.message || String(result.reason),
            });
        }
    });
};

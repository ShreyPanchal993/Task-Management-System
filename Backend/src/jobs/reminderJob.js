import Task from "../models/Task.js";
import logger from "../config/logger.js";
import {
    dispatchNotificationsNonBlocking,
    isSmtpConfigured,
    sendDueSoonReminderEmail,
} from "../services/emailService.js";
import { createInAppNotifications } from "../services/notificationService.js";

const REMINDER_INTERVAL_MS = 30 * 60 * 1000; // Check every 30 minutes
const STARTUP_DELAY_MS = 15 * 1000;
const HOURS_24_MS = 24 * 60 * 60 * 1000;

export const runDueSoonReminders = async (now = new Date()) => {
    const startOfToday = new Date(now);
    startOfToday.setHours(0, 0, 0, 0);
    const next24Hours = new Date(now.getTime() + HOURS_24_MS);

    const dueSoonTasks = await Task.find({
        status: { $ne: "Completed" },
        dueReminderSentAt: null,
        dueDate: { $gte: startOfToday, $lte: next24Hours },
    })
        .populate("assignedTo", "name email emailPreferences")
        .lean();

    let processed = 0;
    const smtpEnabled = isSmtpConfigured();

    for (const task of dueSoonTasks) {
        const assignees = task.assignedTo || [];
        const assigneeIds = assignees.map((u) => u?._id || u).filter(Boolean);
        const emailRecipients = smtpEnabled
            ? assignees.filter((u) => u?.email && u.emailPreferences?.dueReminders !== false)
            : [];

        // Claim the reminder atomically first so concurrent runs never double-send
        const claim = await Task.updateOne(
            { _id: task._id, dueReminderSentAt: null },
            { $set: { dueReminderSentAt: now } }
        );

        if (claim?.modifiedCount === 0) {
            continue;
        }

        if (assigneeIds.length > 0) {
            await createInAppNotifications({
                recipientIds: assigneeIds,
                taskId: task._id,
                type: "due_soon",
                title: "Task Due Within 24h",
                message: `"${task.title}" is due soon (${task.progress || 0}% complete)`,
            });
            processed += assigneeIds.length;
        }

        if (emailRecipients.length > 0) {
            await dispatchNotificationsNonBlocking(
                emailRecipients.map((recipient) => sendDueSoonReminderEmail({ recipient, task })),
                "due_reminder"
            );
        }
    }

    if (processed > 0) {
        logger.info("Due-soon reminders dispatched", { processed, smtpEnabled });
    }

    return { skipped: false, processed };
};

const startReminderJob = () => {
    const startupTimer = setTimeout(() => {
        runDueSoonReminders().catch((err) =>
            logger.warn("Initial due-soon reminder run failed", { error: err.message })
        );
    }, STARTUP_DELAY_MS);
    startupTimer.unref?.();

    const intervalTimer = setInterval(() => {
        runDueSoonReminders().catch((err) =>
            logger.warn("Scheduled due-soon reminder run failed", { error: err.message })
        );
    }, REMINDER_INTERVAL_MS);
    intervalTimer.unref?.();

    logger.info("Due-soon reminder job scheduled (every 30m)", {
        smtpEnabled: isSmtpConfigured(),
    });
};

export default startReminderJob;

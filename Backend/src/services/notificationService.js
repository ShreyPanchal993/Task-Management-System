import * as notificationRepository from "../repositories/notificationRepository.js";
import { emitNotificationEvent } from "./notificationStreamService.js";
import ApiError from "../utils/ApiError.js";
import logger from "../config/logger.js";

const createInAppNotifications = async ({
    recipientIds = [],
    actorId = null,
    taskId = null,
    type,
    title,
    message,
}) => {
    const actorStr = actorId ? actorId.toString() : null;
    const uniqueRecipients = [
        ...new Set(
            recipientIds
                .map((id) => (id?._id || id)?.toString())
                .filter((id) => id && id !== actorStr)
        ),
    ];

    if (uniqueRecipients.length === 0) {
        return [];
    }

    const docs = uniqueRecipients.map((recipient) => ({
        recipient,
        actor: actorId || null,
        task: taskId || null,
        type,
        title: String(title || "").slice(0, 160),
        message: String(message || "").slice(0, 400),
    }));

    try {
        const createdDocs = await notificationRepository.createNotifications(docs);
        if (Array.isArray(createdDocs)) {
            createdDocs.forEach((doc) => {
                if (doc?.recipient) {
                    emitNotificationEvent(doc.recipient, "notifications:new", {
                        notification: doc,
                    });
                }
            });
        }
        return createdDocs;
    } catch (error) {
        logger.warn("Failed to create in-app notifications", {
            type,
            error: error.message,
        });
        return [];
    }
};

const getUserNotifications = async (userId, query = {}) => {
    return notificationRepository.getNotificationsForUser(userId, query);
};

const markAsRead = async (notificationId, userId) => {
    const updated = await notificationRepository.markNotificationAsRead(notificationId, userId);
    if (!updated) {
        throw ApiError.notFound("Notification not found");
    }
    emitNotificationEvent(userId, "notifications:sync", { action: "read", id: notificationId });
    return updated;
};

const markAllAsRead = async (userId) => {
    await notificationRepository.markAllAsRead(userId);
    emitNotificationEvent(userId, "notifications:sync", { action: "read_all" });
    return { markedAllRead: true };
};

const deleteNotification = async (notificationId, userId) => {
    const deleted = await notificationRepository.deleteNotification(notificationId, userId);
    if (!deleted) {
        throw ApiError.notFound("Notification not found");
    }
    emitNotificationEvent(userId, "notifications:sync", { action: "delete", id: notificationId });
    return { deleted: true, id: notificationId };
};

export {
    createInAppNotifications,
    getUserNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
};

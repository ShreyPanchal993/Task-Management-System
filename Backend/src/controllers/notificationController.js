import * as notificationService from "../services/notificationService.js";
import { registerNotificationClient } from "../services/notificationStreamService.js";
import ApiSuccess from "../utils/ApiSuccess.js";
import ApiError from "../utils/ApiError.js";

const resolveApiError = (error) => (
    error instanceof ApiError
        ? error
        : ApiError.internal(error.message)
);

const getNotifications = async (req, res) => {
    try {
        const query = req.validated?.query || req.query;
        const data = await notificationService.getUserNotifications(req.user._id, query);
        return ApiSuccess.ok(res, "Notifications fetched successfully", data);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const markAsRead = async (req, res) => {
    try {
        const updated = await notificationService.markAsRead(req.params.id, req.user._id);
        return ApiSuccess.ok(res, "Notification marked as read", updated);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const markAllAsRead = async (req, res) => {
    try {
        const result = await notificationService.markAllAsRead(req.user._id);
        return ApiSuccess.ok(res, "All notifications marked as read", result);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const deleteNotification = async (req, res) => {
    try {
        const result = await notificationService.deleteNotification(req.params.id, req.user._id);
        return ApiSuccess.ok(res, "Notification deleted successfully", result);
    } catch (error) {
        const apiError = resolveApiError(error);
        return res.status(apiError.statusCode).json(apiError);
    }
};

const streamNotifications = (req, res) => {
    registerNotificationClient(req.user._id, req, res);
};

export {
    getNotifications,
    streamNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
};

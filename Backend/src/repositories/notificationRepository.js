import Notification from "../models/Notification.js";

const actorPopulate = { path: "actor", select: "name profilePicture" };
const taskPopulate = { path: "task", select: "title status priority dueDate" };

const createNotifications = async (docs = []) => {
    if (!Array.isArray(docs) || docs.length === 0) {
        return [];
    }
    return Notification.insertMany(docs, { ordered: false });
};

const getNotificationsForUser = async (userId, { unreadOnly = false, limit = 20 } = {}) => {
    const filter = { recipient: userId };
    if (unreadOnly) {
        filter.isRead = false;
    }

    const [notifications, unreadCount] = await Promise.all([
        Notification.find(filter)
            .populate(actorPopulate)
            .populate(taskPopulate)
            .sort({ createdAt: -1 })
            .limit(limit)
            .lean(),
        Notification.countDocuments({ recipient: userId, isRead: false }),
    ]);

    return { notifications, unreadCount };
};

const markNotificationAsRead = async (notificationId, userId) => {
    return Notification.findOneAndUpdate(
        { _id: notificationId, recipient: userId },
        { isRead: true, readAt: new Date() },
        { new: true }
    )
        .populate(actorPopulate)
        .populate(taskPopulate)
        .lean();
};

const markAllAsRead = async (userId) => {
    return Notification.updateMany(
        { recipient: userId, isRead: false },
        { $set: { isRead: true, readAt: new Date() } }
    );
};

const deleteNotification = async (notificationId, userId) => {
    return Notification.findOneAndDelete({ _id: notificationId, recipient: userId });
};

export {
    createNotifications,
    getNotificationsForUser,
    markNotificationAsRead,
    markAllAsRead,
    deleteNotification,
};

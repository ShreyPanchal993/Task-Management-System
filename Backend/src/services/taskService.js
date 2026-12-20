import * as taskRepository from '../repositories/taskRepository.js';
import * as userRepository from "../repositories/userRepository.js";
import { normalizeBlockerReason, normalizeTaskInput } from "../utils/inputSecurity.js";
import ApiError from "../utils/ApiError.js";
import { canManageAllTasks } from "../utils/taskHelpers.js";
import {
    dispatchNotificationsNonBlocking,
    isSmtpConfigured,
    sendBlockerFlaggedEmail,
    sendBlockerResolvedEmail,
    sendTaskAssignedEmail,
} from "./emailService.js";
import { createInAppNotifications } from "./notificationService.js";

const MAX_ACTIVITY_LOG_ENTRIES = 30;

const appendActivity = (task, actorId, action, message) => {
    const existingLog = Array.isArray(task.activityLog) ? [...task.activityLog] : [];
    existingLog.push({
        action,
        message: message.slice(0, 300),
        actor: actorId || null,
        createdAt: new Date(),
    });
    task.activityLog = existingLog.slice(-MAX_ACTIVITY_LOG_ENTRIES);
    task.lastActivityAt = new Date();
};

const clearBlockerFields = (task) => {
    task.blockerReason = "";
    task.blockedBy = null;
    task.blockedAt = null;
};

const isUserAssignedToTask = (task, user) =>
    task.assignedTo.some((u) => (u._id || u).toString() === user._id.toString());

const assertCanUpdateProgress = (task, user, actionLabel = "update this task") => {
    if (!canManageAllTasks(user) && !isUserAssignedToTask(task, user)) {
        throw ApiError.forbidden(`Unauthorized to ${actionLabel}`);
    }
};

const buildInAppNotificationMeta = (task, actor, eventType) => {
    const actorName = actor?.name || "A teammate";
    if (eventType === "assigned") {
        return {
            type: "task_assigned",
            title: "New Task Assigned",
            message: `${actorName} assigned you to "${task.title}"`,
        };
    }
    if (eventType === "blocked") {
        return {
            type: "blocker_flagged",
            title: "Task Flagged as Blocked",
            message: `${actorName} blocked "${task.title}": ${task.blockerReason || "Blocker reported"}`,
        };
    }
    return {
        type: "blocker_resolved",
        title: "Blocker Resolved",
        message: `${actorName} resolved the blocker on "${task.title}"`,
    };
};

const notifyAssignedUsers = async (task, userIds = [], actor, emailType = "assigned") => {
    if (!Array.isArray(userIds) || userIds.length === 0) {
        return;
    }

    const actorId = actor?._id?.toString();
    const targetIds = [...new Set(userIds.map((id) => (id?._id || id)?.toString()).filter((id) => id && id !== actorId))];
    if (targetIds.length === 0) return;

    const meta = buildInAppNotificationMeta(task, actor, emailType);
    const inAppPromise = createInAppNotifications({
        recipientIds: targetIds,
        actorId: actor?._id || null,
        taskId: task._id,
        ...meta,
    });

    if (!isSmtpConfigured()) {
        await inAppPromise;
        return;
    }

    const users = await userRepository.getUsersByIds(targetIds);

    const emails = users
        .filter((recipient) => {
            if (!recipient?.email) return false;
            if (emailType === "assigned") return recipient.emailPreferences?.assignments !== false;
            return recipient.emailPreferences?.blockers !== false;
        })
        .map((recipient) => {
            if (emailType === "assigned") {
                return sendTaskAssignedEmail({ recipient, task, assignedByName: actor?.name });
            }
            if (emailType === "blocked") {
                return sendBlockerFlaggedEmail({ recipient, task, flaggedByName: actor?.name });
            }
            return sendBlockerResolvedEmail({ recipient, task, resolvedByName: actor?.name });
        });

    await Promise.all([
        inAppPromise,
        dispatchNotificationsNonBlocking(emails, emailType),
    ]);
};

const validateTaskAssignments = async (actor, assignedTo = []) => {
    if (!Array.isArray(assignedTo)) {
        throw ApiError.badRequest("assignedTo must be an array of user IDs");
    }

    if (assignedTo.length === 0) {
        return;
    }

    const assignedUsers = await userRepository.getUsersByIds(assignedTo);

    if (assignedUsers.length !== assignedTo.length) {
        throw ApiError.badRequest("One or more assigned users were not found");
    }

    const superAdminAssignees = assignedUsers.filter((user) => user.role === "super_admin");

    if (superAdminAssignees.length > 0) {
        throw ApiError.forbidden("Tasks cannot be assigned to super admins");
    }

    if (actor.role === "admin") {
        const invalidAssignees = assignedUsers.filter((user) => user.role !== "member");

        if (invalidAssignees.length > 0) {
            throw ApiError.forbidden("Admins can assign tasks only to members");
        }
    }
};

const getTasks = async (user, filter = {}) => { 
    const tasks = await taskRepository.getTasks(user, filter);
    return tasks;
};

const getTaskById = async (taskId) => { 
    const task = await taskRepository.getTaskById(taskId);
    return task;
};

const getAccessibleTaskById = async (taskId, user) => {
    const task = await taskRepository.getTaskById(taskId, user);

    if (!task) {
        throw ApiError.notFound("Task not found");
    }

    return task;
};

const createTask = async (taskData, actor) => { 
    const normalizedTaskData = normalizeTaskInput(taskData);
    await validateTaskAssignments(actor, normalizedTaskData.assignedTo || []);

    const now = new Date();
    normalizedTaskData.lastActivityAt = now;
    normalizedTaskData.activityLog = [
        {
            action: "created",
            message: "Task created",
            actor: actor._id,
            createdAt: now,
        },
    ];

    const newTask = await taskRepository.createTask(normalizedTaskData);
    void notifyAssignedUsers(newTask, normalizedTaskData.assignedTo || [], actor, "assigned");
    return newTask;
}; 

const updateTask = async (task, taskData, user) => { 
    if (!canManageAllTasks(user)) {
        throw ApiError.forbidden("Only admins can update task details");
    }

    const normalizedTaskData = normalizeTaskInput(taskData);
    const prevAssigneeIds = new Set(
        (task.assignedTo || []).map((u) => (u._id || u).toString())
    );
    const dueDateChanged =
        normalizedTaskData.dueDate &&
        new Date(normalizedTaskData.dueDate).getTime() !== new Date(task.dueDate).getTime();

    task.title = normalizedTaskData.title || task.title;
    task.description = typeof normalizedTaskData.description !== "undefined"
        ? normalizedTaskData.description
        : task.description;
    task.priority = normalizedTaskData.priority || task.priority;
    if (typeof normalizedTaskData.startDate !== "undefined") {
        task.startDate = normalizedTaskData.startDate;
    }
    task.dueDate = normalizedTaskData.dueDate || task.dueDate;
    if (task.startDate && task.dueDate && new Date(task.dueDate) < new Date(task.startDate)) {
        throw ApiError.badRequest("Due date must be on or after start date");
    }
    if (dueDateChanged) {
        task.dueReminderSentAt = null;
    }
    if (typeof normalizedTaskData.estimatedHours !== "undefined") {
        task.estimatedHours = normalizedTaskData.estimatedHours;
    }
    task.todoChecklist = normalizedTaskData.todoChecklist || task.todoChecklist;
    task.attachments = normalizedTaskData.attachments || task.attachments;

    let newlyAssignedIds = [];
    if (normalizedTaskData.assignedTo) {
        await validateTaskAssignments(user, normalizedTaskData.assignedTo);
        newlyAssignedIds = normalizedTaskData.assignedTo.filter(
            (id) => !prevAssigneeIds.has(id.toString())
        );
        task.assignedTo = normalizedTaskData.assignedTo;
    }

    appendActivity(task, user._id, "updated", "Updated task details");

    const updatedTask = await taskRepository.updateTask(task);
    if (newlyAssignedIds.length > 0) {
        void notifyAssignedUsers(updatedTask, newlyAssignedIds, user, "assigned");
    }
    return updatedTask;
};

const deleteTask = async (taskId) => { 
    const deleted = await taskRepository.deleteTask(taskId);
    return deleted;
};   

const updateTaskStatus = async (task, status, user, blockerReason = "") => { 
    assertCanUpdateProgress(task, user, "update this task's status");

    const prevStatus = task.status;

    if (status === "Blocked") {
        const cleanReason = normalizeBlockerReason(blockerReason || task.blockerReason || "");
        if (!cleanReason) {
            throw ApiError.badRequest("Please provide a blocker reason when marking a task as Blocked");
        }
        task.status = "Blocked";
        task.blockerReason = cleanReason;
        task.blockedBy = user._id;
        task.blockedAt = new Date();
        appendActivity(task, user._id, "blocked", `Flagged as blocked: ${cleanReason}`);
    } else {
        const wasBlocked = prevStatus === "Blocked";
        task.status = status;

        if (status === "Completed") {
            task.todoChecklist.forEach((item) => {
                item.completed = true;
            });
            task.progress = 100;
            clearBlockerFields(task);
            appendActivity(task, user._id, "completed", "Marked task as completed");
        } else if (wasBlocked) {
            clearBlockerFields(task);
            appendActivity(task, user._id, "unblocked", `Blocker resolved and moved to ${status}`);
        } else if (prevStatus !== status) {
            appendActivity(task, user._id, "status_changed", `Status changed from ${prevStatus} to ${status}`);
        } else {
            task.lastActivityAt = new Date();
        }
    }

    const updatedTask = await taskRepository.updateTaskStatus(task);
    if (status === "Blocked") {
        const recipients = [task.createdBy, ...(task.assignedTo || [])].filter(Boolean);
        void notifyAssignedUsers(updatedTask, recipients, user, "blocked");
    } else if (prevStatus === "Blocked") {
        void notifyAssignedUsers(updatedTask, task.assignedTo || [], user, "unblocked");
    }
    return updatedTask;
};

const updateTaskBlocker = async (task, { blocked, reason = "" }, user) => {
    assertCanUpdateProgress(task, user, "update blocker state for this task");

    if (blocked) {
        if (task.status === "Completed") {
            throw ApiError.badRequest("Completed tasks cannot be marked as blocked");
        }
        const cleanReason = normalizeBlockerReason(reason);
        if (cleanReason.length < 3) {
            throw ApiError.badRequest("Blocker reason must be at least 3 characters");
        }

        task.status = "Blocked";
        task.blockerReason = cleanReason;
        task.blockedBy = user._id;
        task.blockedAt = new Date();
        appendActivity(task, user._id, "blocked", `Flagged as blocked: ${cleanReason}`);
    } else {
        const cleanResolution = normalizeBlockerReason(reason);
        clearBlockerFields(task);
        const progress = task.progress || 0;
        task.status = progress >= 100 ? "Completed" : progress > 0 ? "In Progress" : "Pending";
        appendActivity(
            task,
            user._id,
            "unblocked",
            cleanResolution ? `Blocker resolved: ${cleanResolution}` : `Blocker resolved · resumed ${task.status}`
        );
    }

    const updatedTask = await taskRepository.updateTaskStatus(task);
    if (blocked) {
        const recipients = [task.createdBy, ...(task.assignedTo || [])].filter(Boolean);
        void notifyAssignedUsers(updatedTask, recipients, user, "blocked");
    } else {
        void notifyAssignedUsers(updatedTask, task.assignedTo || [], user, "unblocked");
    }
    return updatedTask;
};

const updateTaskChecklist = async (task, todoChecklist, user) => { 
    const normalizedChecklist = normalizeTaskInput({ todoChecklist }).todoChecklist;
    task.todoChecklist = normalizedChecklist;

    const completedCount = normalizedChecklist.filter(item => item.completed).length;
    const totalItems = normalizedChecklist.length;
    task.progress = totalItems > 0 ? Math.round((completedCount / totalItems) * 100) : 0;

    if (task.progress === 100) {
        task.status = 'Completed';
        clearBlockerFields(task);
        appendActivity(task, user?._id, "completed", "Completed all checklist items");
    } else {
        if (task.status !== 'Blocked') {
            task.status = task.progress > 0 ? 'In Progress' : 'Pending';
        }
        appendActivity(
            task,
            user?._id,
            "checklist_updated",
            `Updated checklist (${completedCount}/${totalItems} done · ${task.progress}%)`
        );
    }

    const updatedTask = await taskRepository.updateTaskChecklist(task);
    return updatedTask;
};

const getDashboardData = async () => {
    const dashboardData = await taskRepository.getDashboardData();
    return dashboardData;
};

const getUserDashboardData = async (userId) => { 
    const dashboardData = await taskRepository.getUserDashboardData(userId);
    return dashboardData;
};   

export { 
    getTasks, 
    getTaskById,
    getAccessibleTaskById,
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    updateTaskBlocker,
    updateTaskChecklist,
    getDashboardData,
    getUserDashboardData
};

import mongoose from "mongoose";
import Task from "../models/Task.js";
import { TASK_STATUS, TASK_PRIORITIES } from "../constants/constants.js";
import { canManageAllTasks } from "../utils/taskHelpers.js";

const taskListPopulate = { path: "assignedTo", select: "name email profilePicture" };
const projectPopulate = { path: "project", select: "name status" };
const blockedByPopulate = { path: "blockedBy", select: "name email profilePicture" };
const activityActorPopulate = { path: "activityLog.actor", select: "name profilePicture" };

const MS_PER_HOUR = 60 * 60 * 1000;
const MS_PER_DAY = 24 * MS_PER_HOUR;

const getStartOfToday = (now = new Date()) => {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    return start;
};

const buildTaskVisibilityFilter = (user, filter = {}) => {
    const { adminProjectIds, ...restFilter } = filter;
    const base = canManageAllTasks(user) ? { ...restFilter } : { ...restFilter, assignedTo: user._id };

    if (base.assignedTo && typeof base.assignedTo === "string" && mongoose.Types.ObjectId.isValid(base.assignedTo)) {
        base.assignedTo = new mongoose.Types.ObjectId(base.assignedTo);
    }

    if (base.project && typeof base.project === "string" && mongoose.Types.ObjectId.isValid(base.project)) {
        base.project = new mongoose.Types.ObjectId(base.project);
    }

    if (user.role === "admin" && Array.isArray(adminProjectIds)) {
        if (base.project) {
            const allowedSet = new Set(adminProjectIds.map((id) => id.toString()));
            if (!allowedSet.has(base.project.toString())) {
                base.project = { $in: [] };
            }
        } else {
            base.project = { $in: adminProjectIds };
        }
    }

    return base;
};

const buildTaskStatusSummary = (statusCounts = []) => {
    const countMap = statusCounts.reduce((acc, statusItem) => {
        acc[statusItem._id] = statusItem.count;
        return acc;
    }, {});

    return {
        all: Object.values(countMap).reduce((total, count) => total + count, 0),
        pendingTasks: countMap.Pending || 0,
        inProgressTasks: countMap["In Progress"] || 0,
        blockedTasks: countMap.Blocked || 0,
        completedTasks: countMap.Completed || 0,
    };
};

const classifyTaskRisk = (task, now = new Date()) => {
    const startOfToday = getStartOfToday(now);
    const dueDate = task.dueDate ? new Date(task.dueDate) : null;
    const isBlocked = task.status === "Blocked";
    const isOverdue = Boolean(dueDate && dueDate.getTime() < startOfToday.getTime());
    const hoursUntilDue = dueDate ? (dueDate.getTime() - now.getTime()) / MS_PER_HOUR : null;
    const daysLeft = dueDate
        ? Math.ceil((dueDate.getTime() - startOfToday.getTime()) / MS_PER_DAY)
        : null;

    const lastActive = new Date(task.lastActivityAt || task.updatedAt || task.createdAt || now);
    const inactiveDays = Math.max(0, Math.floor((now.getTime() - lastActive.getTime()) / MS_PER_DAY));

    const isDueSoonAtRisk = !isOverdue && hoursUntilDue !== null && hoursUntilDue <= 48 && (task.progress || 0) < 60;
    const isStale = !isBlocked && !isOverdue && inactiveDays >= 4 && hoursUntilDue !== null && hoursUntilDue <= 7 * 24;

    let riskType = null;
    let riskLabel = "";
    let severityScore = 0;

    if (isBlocked) {
        riskType = "blocked";
        riskLabel = task.blockerReason
            ? `Blocked: ${task.blockerReason}`
            : "Blocked and awaiting resolution";
        severityScore = isOverdue ? 500 : 400;
    } else if (isOverdue) {
        riskType = "overdue";
        const overdueDays = Math.max(1, Math.abs(daysLeft || 1));
        riskLabel = `Overdue by ${overdueDays}d · ${task.progress || 0}% done`;
        severityScore = 300 + overdueDays;
    } else if (isDueSoonAtRisk) {
        riskType = "due_soon";
        riskLabel = daysLeft <= 0
            ? `Due today · ${task.progress || 0}% done`
            : `Due in ${daysLeft}d · ${task.progress || 0}% done`;
        severityScore = 200;
    } else if (isStale) {
        riskType = "stale";
        riskLabel = `No updates for ${inactiveDays}d · due in ${Math.max(1, daysLeft || 1)}d`;
        severityScore = 100 + inactiveDays;
    }

    return {
        isBlocked,
        isOverdue,
        isDueSoonAtRisk,
        isStale,
        riskType,
        riskLabel,
        daysLeft,
        inactiveDays,
        severityScore,
    };
};

const computeRiskSnapshot = (openTasks = [], now = new Date()) => {
    let blockedCount = 0;
    let overdueCount = 0;
    let dueSoonAtRiskCount = 0;
    let staleCount = 0;
    const flaggedTasks = [];

    openTasks.forEach((task) => {
        const risk = classifyTaskRisk(task, now);
        if (risk.isBlocked) blockedCount += 1;
        if (risk.isOverdue) overdueCount += 1;
        if (risk.isDueSoonAtRisk) dueSoonAtRiskCount += 1;
        if (risk.isStale) staleCount += 1;

        if (risk.riskType) {
            flaggedTasks.push({
                _id: task._id,
                title: task.title,
                status: task.status,
                priority: task.priority,
                progress: task.progress || 0,
                dueDate: task.dueDate,
                blockerReason: task.blockerReason || "",
                blockedBy: task.blockedBy || null,
                blockedAt: task.blockedAt || null,
                assignedTo: task.assignedTo || [],
                estimatedHours: task.estimatedHours ?? null,
                riskType: risk.riskType,
                riskLabel: risk.riskLabel,
                daysLeft: risk.daysLeft,
                inactiveDays: risk.inactiveDays,
                severityScore: risk.severityScore,
            });
        }
    });

    flaggedTasks.sort((a, b) => {
        if (b.severityScore !== a.severityScore) {
            return b.severityScore - a.severityScore;
        }
        return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
    });

    return {
        riskSummary: {
            blockedCount,
            overdueCount,
            dueSoonAtRiskCount,
            staleCount,
            totalAtRiskCount: flaggedTasks.length,
        },
        attentionTasks: flaggedTasks.slice(0, 6).map(({ severityScore: _severityScore, ...item }) => item),
    };
};

const getTasks = async (user, filter = {}) => { 
    const baseFilter = buildTaskVisibilityFilter(user, filter);
    let summaryFilter = canManageAllTasks(user) ? {} : { assignedTo: user._id };

    if (canManageAllTasks(user) && filter.assignedTo) {
        summaryFilter = {
            assignedTo: mongoose.Types.ObjectId.isValid(filter.assignedTo)
                ? new mongoose.Types.ObjectId(filter.assignedTo)
                : filter.assignedTo
        };
    }

    const [tasksRaw, statusCounts] = await Promise.all([
        Task.find(baseFilter)
            .populate(taskListPopulate)
            .populate(projectPopulate)
            .populate(blockedByPopulate)
            .sort({ createdAt: -1 })
            .lean(),
        Task.aggregate([
            { $match: summaryFilter },
            { $group: { _id: "$status", count: { $sum: 1 } } },
        ]),
    ]);

    const tasks = tasksRaw.map(task => ({
        ...task,
        completedTodoCount: (task.todoChecklist || []).filter(item => item.completed).length,
    }));

    return { 
        tasks, 
        statusSummary: buildTaskStatusSummary(statusCounts),
    };
};

const getTaskById = async (taskId, user) => {
    const filter = user ? buildTaskVisibilityFilter(user, { _id: taskId }) : { _id: taskId };
    return Task.findOne(filter)
        .populate(taskListPopulate)
        .populate(projectPopulate)
        .populate(blockedByPopulate)
        .populate(activityActorPopulate);
};

const createTask = async (taskData) => {  
    const newTask = await Task.create(taskData);
    return Task.findById(newTask._id)
        .populate(taskListPopulate)
        .populate(projectPopulate)
        .populate(blockedByPopulate)
        .populate(activityActorPopulate);
};

const updateTask = async (taskData) => {
    const assignedToIds = taskData.assignedTo?.map(user => user._id || user) || [];
    const updatedTask = await Task.findByIdAndUpdate(
        taskData._id, 
        { 
            title: taskData.title,
            description: taskData.description,
            priority: taskData.priority,
            status: taskData.status,
            project: taskData.project?._id || taskData.project || null,
            startDate: taskData.startDate ?? null,
            dueDate: taskData.dueDate,
            estimatedHours: taskData.estimatedHours ?? null,
            blockerReason: taskData.blockerReason || "",
            blockedBy: taskData.blockedBy?._id || taskData.blockedBy || null,
            blockedAt: taskData.blockedAt || null,
            lastActivityAt: taskData.lastActivityAt || new Date(),
            dueReminderSentAt: typeof taskData.dueReminderSentAt !== "undefined" ? taskData.dueReminderSentAt : undefined,
            assignedTo: assignedToIds,
            attachments: taskData.attachments,
            todoChecklist: taskData.todoChecklist,
            activityLog: taskData.activityLog || [],
            progress: taskData.progress,
        }, 
        { new: true, runValidators: true }
    )
        .populate(taskListPopulate)
        .populate(projectPopulate)
        .populate(blockedByPopulate)
        .populate(activityActorPopulate);
    return updatedTask;
};

const deleteTask = async (taskId) => { 
    const deleted = await Task.findByIdAndDelete(taskId);
    return deleted;
};

const updateTaskStatus = async (task) => {
    const assignedToIds = task.assignedTo.map(user => user._id || user);
    const updatedTask = await Task.findByIdAndUpdate(
        task._id, 
        { 
            status: task.status,
            todoChecklist: task.todoChecklist,
            progress: task.progress,
            blockerReason: task.blockerReason || "",
            blockedBy: task.blockedBy?._id || task.blockedBy || null,
            blockedAt: task.blockedAt || null,
            lastActivityAt: task.lastActivityAt || new Date(),
            activityLog: task.activityLog || [],
            assignedTo: assignedToIds
        }, 
        { new: true }
    )
        .populate(taskListPopulate)
        .populate(projectPopulate)
        .populate(blockedByPopulate)
        .populate(activityActorPopulate);
    return updatedTask;
};

const updateTaskChecklist = async (task) => { 
    const assignedToIds = task.assignedTo.map(user => user._id || user);
    const updatedTask = await Task.findByIdAndUpdate(
        task._id, 
        { 
            todoChecklist: task.todoChecklist,
            progress: task.progress,
            status: task.status,
            blockerReason: task.blockerReason || "",
            blockedBy: task.blockedBy?._id || task.blockedBy || null,
            blockedAt: task.blockedAt || null,
            lastActivityAt: task.lastActivityAt || new Date(),
            activityLog: task.activityLog || [],
            assignedTo: assignedToIds
        }, 
        { new: true }
    )
        .populate(taskListPopulate)
        .populate(projectPopulate)
        .populate(blockedByPopulate)
        .populate(activityActorPopulate);

    return updatedTask;
};

const buildDashboardSnapshot = async (matchFilter = {}) => {
    const now = new Date();
    const [taskDistributionRaw, taskPriorityLevelRaw, openTasks, recentTasks] = await Promise.all([
        Task.aggregate([{ $match: matchFilter }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
        Task.aggregate([{ $match: matchFilter }, { $group: { _id: '$priority', count: { $sum: 1 } } }]),
        Task.find({ ...matchFilter, status: { $ne: 'Completed' } })
            .populate(taskListPopulate)
            .populate(projectPopulate)
            .populate(blockedByPopulate)
            .select('title status priority dueDate progress blockerReason blockedBy blockedAt lastActivityAt updatedAt createdAt assignedTo project estimatedHours')
            .lean(),
        Task.find(matchFilter)
            .populate(projectPopulate)
            .sort({ createdAt: -1 })
            .limit(5)
            .select('title status priority project dueDate createdAt blockerReason')
            .lean(),
    ]);

    const taskDistribution = TASK_STATUS.reduce((acc, status) => {
        acc[status.replace(/\s+/g, '')] = taskDistributionRaw.find(i => i._id === status)?.count || 0;
        return acc;
    }, {});
    taskDistribution['All'] = taskDistributionRaw.reduce((a, b) => a + b.count, 0);

    const taskPriorityLevel = TASK_PRIORITIES.reduce((acc, priority) => {
        acc[priority] = taskPriorityLevelRaw.find(i => i._id === priority)?.count || 0;
        return acc;
    }, {});

    const { riskSummary, attentionTasks } = computeRiskSnapshot(openTasks, now);

    return {
        statistics: {
            totalTasks: taskDistribution['All'],
            pendingTasks: taskDistribution['Pending'] || 0,
            inProgressTasks: taskDistribution['InProgress'] || 0,
            blockedTasks: taskDistribution['Blocked'] || 0,
            completedTasks: taskDistribution['Completed'] || 0,
            overdueTasks: riskSummary.overdueCount,
            atRiskTasks: riskSummary.totalAtRiskCount,
        },
        charts: { taskDistribution, taskPriorityLevel },
        riskSummary,
        attentionTasks,
        recentTasks,
    };
};

const getDashboardData = async (matchFilter = {}) => { 
    return buildDashboardSnapshot(matchFilter);
}; 

const getUserDashboardData = async (userId) => { 
    try {
        const normalizedUserId = mongoose.Types.ObjectId.isValid(userId)
            ? new mongoose.Types.ObjectId(userId)
            : userId;
        return await buildDashboardSnapshot({ assignedTo: normalizedUserId });
    } catch (error) {
        throw new Error('Error fetching user dashboard data: ' + error.message, { cause: error });
    }
};

export { 
    getTasks, 
    getTaskById,
    createTask,
    updateTask,
    deleteTask,
    updateTaskStatus,
    updateTaskChecklist,
    getDashboardData,
    getUserDashboardData,
    classifyTaskRisk,
    computeRiskSnapshot,
};

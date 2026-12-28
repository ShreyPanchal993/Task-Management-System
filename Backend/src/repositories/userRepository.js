import User from "../models/User.js";
import Task from "../models/Task.js";
import Project from "../models/Project.js";
import TimelineBifurcation from "../models/TimelineBifurcation.js";
import ApiError from "../utils/ApiError.js";

const resolveWorkloadLevel = ({ activeTasks, overdueTasks, blockedTasks, activeEstimatedHours }) => {
    if (activeTasks >= 6 || overdueTasks >= 2 || blockedTasks >= 2 || activeEstimatedHours >= 24) {
        return "Heavy";
    }
    if (activeTasks >= 3 || overdueTasks === 1 || blockedTasks === 1 || activeEstimatedHours >= 10) {
        return "Balanced";
    }
    return "Light";
};

const getUsers = async () => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [users, taskCounts, activeProjects] = await Promise.all([
        User.find({ role: { $in: ["member", "admin"] } })
            .select("-password -inviteTokenHash -mfaSecretEncrypted -mfaPendingSecretEncrypted -mfaBackupCodes")
            .lean(),
        Task.aggregate([
            { $unwind: "$assignedTo" },
            {
                $group: {
                    _id: "$assignedTo",
                    pendingTasks: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Pending"] }, 1, 0],
                        },
                    },
                    inProgressTasks: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0],
                        },
                    },
                    blockedTasks: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Blocked"] }, 1, 0],
                        },
                    },
                    completedTasks: {
                        $sum: {
                            $cond: [{ $eq: ["$status", "Completed"] }, 1, 0],
                        },
                    },
                    overdueTasks: {
                        $sum: {
                            $cond: [
                                {
                                    $and: [
                                        { $ne: ["$status", "Completed"] },
                                        { $lt: ["$dueDate", startOfToday] },
                                    ],
                                },
                                1,
                                0,
                            ],
                        },
                    },
                    activeEstimatedHours: {
                        $sum: {
                            $cond: [
                                { $ne: ["$status", "Completed"] },
                                { $ifNull: ["$estimatedHours", 0] },
                                0,
                            ],
                        },
                    },
                },
            },
        ]),
        Project.find({ status: { $ne: "Archived" } })
            .select("_id name status admins members")
            .lean(),
    ]);

    const taskCountMap = new Map(
        taskCounts.map((item) => [item._id.toString(), item])
    );

    const userProjectsMap = new Map();
    activeProjects.forEach((project) => {
        const addProjectRef = (userId, roleInProject) => {
            const key = userId.toString();
            const list = userProjectsMap.get(key) || [];
            if (!list.some((p) => p._id.toString() === project._id.toString())) {
                list.push({
                    _id: project._id,
                    name: project.name,
                    status: project.status,
                    roleInProject,
                });
                userProjectsMap.set(key, list);
            }
        };

        (project.admins || []).forEach((id) => addProjectRef(id, "Admin"));
        (project.members || []).forEach((id) => addProjectRef(id, "Member"));
    });

    return users.map((user) => {
        const counts = taskCountMap.get(user._id.toString());
        const pendingTasks = counts?.pendingTasks || 0;
        const inProgressTasks = counts?.inProgressTasks || 0;
        const blockedTasks = counts?.blockedTasks || 0;
        const completedTasks = counts?.completedTasks || 0;
        const overdueTasks = counts?.overdueTasks || 0;
        const activeEstimatedHours = Math.round((counts?.activeEstimatedHours || 0) * 10) / 10;
        const activeTasks = pendingTasks + inProgressTasks + blockedTasks;

        return {
            ...user,
            projects: userProjectsMap.get(user._id.toString()) || [],
            pendingTasks,
            inProgressTasks,
            blockedTasks,
            completedTasks,
            overdueTasks,
            activeTasks,
            activeEstimatedHours,
            workloadLevel: resolveWorkloadLevel({
                activeTasks,
                overdueTasks,
                blockedTasks,
                activeEstimatedHours,
            }),
        };
    });
};

const getUsersByIds = async (userIds = []) => {
    return User.find({ _id: { $in: userIds } }).select("_id name email role emailPreferences").lean();
};

const getUserById = async (userId) => {
    const user = await User.findById(userId)
        .select("-password -inviteTokenHash -mfaSecretEncrypted -mfaPendingSecretEncrypted -mfaBackupCodes")
        .lean();

    if (!user) {
        throw ApiError.notFound("User not found");
    }

    return user;
};

const updateUserRole = async (userId, role) => {
    const user = await User.findByIdAndUpdate(
        userId,
        { role },
        { new: true, runValidators: true }
    ).select("-password").lean();

    if (!user) {
        throw ApiError.notFound("User not found");
    }

    return user;
};

const getUserAnalytics = async (userId) => {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [user, tasks, timelineSlices] = await Promise.all([
        User.findById(userId)
            .select("_id name email role profilePicture mfaEnabled createdAt")
            .lean(),
        Task.find({ assignedTo: userId })
            .select("title status priority progress dueDate estimatedHours blockerReason createdAt updatedAt lastActivityAt")
            .sort({ updatedAt: -1 })
            .lean(),
        TimelineBifurcation.find({ member: userId })
            .select("title startDate endDate plannedHours status task")
            .populate("task", "title")
            .sort({ startDate: 1 })
            .lean(),
    ]);

    if (!user) {
        throw ApiError.notFound("User not found");
    }

    const totalTasks = tasks.length;
    let pendingTasks = 0;
    let inProgressTasks = 0;
    let blockedTasks = 0;
    let completedTasks = 0;
    let overdueTasks = 0;
    let progressSum = 0;
    let activeEstimatedHours = 0;

    const priorityCounts = { High: 0, Medium: 0, Low: 0 };
    const attentionTasks = [];

    tasks.forEach((task) => {
        progressSum += Number(task.progress || 0);

        if (task.priority && Object.prototype.hasOwnProperty.call(priorityCounts, task.priority)) {
            priorityCounts[task.priority] += 1;
        }

        if (task.status === "Pending") pendingTasks += 1;
        else if (task.status === "In Progress") inProgressTasks += 1;
        else if (task.status === "Blocked") blockedTasks += 1;
        else if (task.status === "Completed") completedTasks += 1;

        const isCompleted = task.status === "Completed";
        const isOverdue = !isCompleted && task.dueDate && new Date(task.dueDate) < startOfToday;

        if (!isCompleted) {
            activeEstimatedHours += Number(task.estimatedHours || 0);
        }

        if (isOverdue) {
            overdueTasks += 1;
        }

        if (task.status === "Blocked" || isOverdue) {
            attentionTasks.push({
                _id: task._id,
                title: task.title,
                status: task.status,
                priority: task.priority,
                progress: task.progress || 0,
                dueDate: task.dueDate,
                blockerReason: task.blockerReason || "",
                isOverdue,
            });
        }
    });

    const activeTasks = pendingTasks + inProgressTasks + blockedTasks;
    const roundedActiveHours = Math.round(activeEstimatedHours * 10) / 10;
    const plannedTimelineHours =
        Math.round(
            timelineSlices.reduce((sum, slice) => sum + Number(slice.plannedHours || 0), 0) * 10
        ) / 10;

    const kpis = {
        totalTasks,
        activeTasks,
        pendingTasks,
        inProgressTasks,
        blockedTasks,
        completedTasks,
        overdueTasks,
        completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        avgProgress: totalTasks > 0 ? Math.round(progressSum / totalTasks) : 0,
        activeEstimatedHours: roundedActiveHours,
        plannedTimelineHours,
        timelineSliceCount: timelineSlices.length,
        workloadLevel: resolveWorkloadLevel({
            activeTasks,
            overdueTasks,
            blockedTasks,
            activeEstimatedHours: roundedActiveHours,
        }),
    };

    return {
        user: {
            ...user,
            mfaEnabled: Boolean(user.mfaEnabled),
        },
        kpis,
        priorityBreakdown: priorityCounts,
        attentionTasks: attentionTasks.slice(0, 6),
        recentTasks: tasks.slice(0, 6).map((t) => ({
            _id: t._id,
            title: t.title,
            status: t.status,
            priority: t.priority,
            progress: t.progress || 0,
            dueDate: t.dueDate,
        })),
        timelineSlices: timelineSlices.slice(0, 6).map((slice) => ({
            _id: slice._id,
            title: slice.title,
            taskTitle: slice.task?.title || "Task",
            startDate: slice.startDate,
            endDate: slice.endDate,
            plannedHours: slice.plannedHours || 0,
            status: slice.status,
        })),
    };
};

const findUserByEmailForInvite = async (email) => {
    return User.findOne({ email }).select("_id name email role inviteStatus");
};

const createPendingInvitedUser = async ({ name, email, role, placeholderPassword, invitedBy }) => {
    return User.create({
        name,
        email,
        role,
        password: placeholderPassword,
        inviteStatus: "pending",
        invitedBy,
    });
};

const updateUserInviteState = async (userId, { name, role, invitedBy, inviteTokenHash, inviteExpiresAt }) => {
    return User.findByIdAndUpdate(
        userId,
        {
            $set: {
                ...(name && { name }),
                ...(role && { role }),
                ...(invitedBy && { invitedBy }),
                inviteStatus: "pending",
                inviteTokenHash,
                inviteExpiresAt,
            },
        },
        { new: true }
    )
        .select("-password -inviteTokenHash -mfaSecretEncrypted -mfaPendingSecretEncrypted -mfaBackupCodes")
        .lean();
};

export {
    getUsers,
    getUsersByIds,
    getUserById,
    updateUserRole,
    getUserAnalytics,
    findUserByEmailForInvite,
    createPendingInvitedUser,
    updateUserInviteState,
};

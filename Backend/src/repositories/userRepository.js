import User from "../models/User.js";
import Task from "../models/Task.js";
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

    const [users, taskCounts] = await Promise.all([
        User.find({ role: { $in: ["member", "admin"] } }).select("-password").lean(),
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
    ]);

    const taskCountMap = new Map(
        taskCounts.map((item) => [item._id.toString(), item])
    );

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
    const user = await User.findById(userId).select("-password").lean();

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

export { getUsers, getUsersByIds, getUserById, updateUserRole };

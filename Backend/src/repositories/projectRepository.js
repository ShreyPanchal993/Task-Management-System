import Project from "../models/Project.js";
import Task from "../models/Task.js";
import User from "../models/User.js";
import ApiError from "../utils/ApiError.js";

const POPULATE_FIELDS = [
    { path: "admins", select: "_id name email profilePicture role" },
    { path: "members", select: "_id name email profilePicture role" },
    { path: "createdBy", select: "_id name email role" },
];

const getProjects = async (filter = {}) => {
    const [projects, taskStats] = await Promise.all([
        Project.find(filter)
            .populate(POPULATE_FIELDS)
            .sort({ createdAt: -1 })
            .lean(),
        Task.aggregate([
            { $match: { project: { $ne: null } } },
            {
                $group: {
                    _id: "$project",
                    totalTasks: { $sum: 1 },
                    pendingTasks: { $sum: { $cond: [{ $eq: ["$status", "Pending"] }, 1, 0] } },
                    inProgressTasks: { $sum: { $cond: [{ $eq: ["$status", "In Progress"] }, 1, 0] } },
                    blockedTasks: { $sum: { $cond: [{ $eq: ["$status", "Blocked"] }, 1, 0] } },
                    completedTasks: { $sum: { $cond: [{ $eq: ["$status", "Completed"] }, 1, 0] } },
                },
            },
        ]),
    ]);

    const statsMap = new Map(taskStats.map((s) => [s._id.toString(), s]));

    return projects.map((project) => {
        const stats = statsMap.get(project._id.toString()) || {};
        const totalTasks = stats.totalTasks || 0;
        const completedTasks = stats.completedTasks || 0;
        const blockedTasks = stats.blockedTasks || 0;
        const activeTasks = totalTasks - completedTasks;

        return {
            ...project,
            taskStats: {
                totalTasks,
                activeTasks,
                pendingTasks: stats.pendingTasks || 0,
                inProgressTasks: stats.inProgressTasks || 0,
                blockedTasks,
                completedTasks,
                completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
            },
        };
    });
};

const getProjectById = async (projectId) => {
    const project = await Project.findById(projectId)
        .populate(POPULATE_FIELDS)
        .lean();

    if (!project) {
        throw ApiError.notFound("Project not found");
    }

    return project;
};

const getProjectTasks = async (projectId) => {
    return Task.find({ project: projectId })
        .populate("assignedTo", "_id name email profilePicture")
        .populate("project", "_id name status")
        .sort({ updatedAt: -1 })
        .lean();
};

const createProject = async (data) => {
    const created = await Project.create(data);
    return getProjectById(created._id);
};

const updateProjectById = async (projectId, updateFields) => {
    const updated = await Project.findByIdAndUpdate(
        projectId,
        { $set: updateFields },
        { new: true, runValidators: true }
    )
        .populate(POPULATE_FIELDS)
        .lean();

    if (!updated) {
        throw ApiError.notFound("Project not found");
    }

    return updated;
};

const deleteProjectById = async (projectId) => {
    const taskCount = await Task.countDocuments({ project: projectId });
    if (taskCount > 0) {
        throw ApiError.badRequest(
            "Cannot delete a project that still has tasks. Archive it or remove its tasks first."
        );
    }

    const deleted = await Project.findByIdAndDelete(projectId);
    if (!deleted) {
        throw ApiError.notFound("Project not found");
    }

    return { deleted: true, id: projectId };
};

const findUsersByIdsWithRoles = async (userIds = []) => {
    if (!userIds.length) return [];
    return User.find({ _id: { $in: userIds } })
        .select("_id name email role")
        .lean();
};

const getAdminManagedProjectIds = async (adminId) => {
    const projects = await Project.find({
        $or: [{ admins: adminId }, { createdBy: adminId }],
    })
        .select("_id")
        .lean();

    return projects.map((p) => p._id);
};

export {
    getProjects,
    getProjectById,
    getProjectTasks,
    createProject,
    updateProjectById,
    deleteProjectById,
    findUsersByIdsWithRoles,
    getAdminManagedProjectIds,
};

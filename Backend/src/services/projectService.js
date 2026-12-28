import * as projectRepository from "../repositories/projectRepository.js";
import ApiError from "../utils/ApiError.js";

const HTML_TAG_PATTERN = /<[^>]+>/;

const sanitizeText = (value, fieldName) => {
    if (typeof value !== "string") return "";
    if (HTML_TAG_PATTERN.test(value)) {
        throw ApiError.badRequest(`${fieldName} cannot contain HTML or script content`);
    }
    return value.trim().replace(/\s+/g, " ");
};

const dedupeIds = (ids = []) => [...new Set(ids.map((id) => id.toString()))];

const isProjectAdmin = (project, actor) => {
    if (!actor || !project) return false;
    if (actor.role === "super_admin") return true;
    const actorId = actor._id.toString();
    const creatorId = (project.createdBy?._id || project.createdBy)?.toString();
    const adminIds = (project.admins || []).map((a) => (a?._id || a)?.toString());
    return creatorId === actorId || adminIds.includes(actorId);
};

const canViewProject = (project, actor) => {
    if (isProjectAdmin(project, actor)) return true;
    const actorId = actor._id.toString();
    const memberIds = (project.members || []).map((m) => (m?._id || m)?.toString());
    return memberIds.includes(actorId);
};

const validateProjectUsers = async ({ adminIds = [], memberIds = [] }) => {
    const allIds = dedupeIds([...adminIds, ...memberIds]);
    if (allIds.length === 0) return;

    const users = await projectRepository.findUsersByIdsWithRoles(allIds);
    const userMap = new Map(users.map((u) => [u._id.toString(), u]));

    for (const id of allIds) {
        if (!userMap.has(id)) {
            throw ApiError.badRequest("One or more selected users do not exist");
        }
    }

    for (const adminId of adminIds) {
        const user = userMap.get(adminId.toString());
        if (user && !["admin", "super_admin"].includes(user.role)) {
            throw ApiError.badRequest(`${user.name} must have an Admin or Super Admin role to lead a project`);
        }
    }

    for (const memberId of memberIds) {
        const user = userMap.get(memberId.toString());
        if (user && user.role !== "member") {
            throw ApiError.badRequest(`${user.name} must have a Member role to be added to Project Members`);
        }
    }
};

const getProjects = async (actor) => {
    let filter = {};
    if (actor.role === "admin") {
        filter = { $or: [{ admins: actor._id }, { createdBy: actor._id }] };
    } else if (actor.role === "member") {
        filter = { members: actor._id };
    }
    return projectRepository.getProjects(filter);
};

const getProjectDetails = async (projectId, actor) => {
    const project = await projectRepository.getProjectById(projectId);
    if (!canViewProject(project, actor)) {
        throw ApiError.forbidden("You do not have access to this project");
    }

    const allTasks = await projectRepository.getProjectTasks(projectId);
    const tasks =
        actor.role === "member"
            ? allTasks.filter((t) =>
                  (t.assignedTo || []).some((u) => (u._id || u).toString() === actor._id.toString())
              )
            : allTasks;
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter((t) => t.status === "Completed").length;
    const blockedTasks = tasks.filter((t) => t.status === "Blocked").length;
    const activeTasks = totalTasks - completedTasks;

    return {
        project,
        tasks,
        kpis: {
            totalTasks,
            activeTasks,
            completedTasks,
            blockedTasks,
            memberCount: (project.members || []).length,
            adminCount: (project.admins || []).length,
            completionRate: totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0,
        },
    };
};

const createProject = async (payload, actor) => {
    const name = sanitizeText(payload.name, "Project name");
    if (!name || name.length < 2) {
        throw ApiError.badRequest("Project name must be at least 2 characters");
    }

    const description =
        typeof payload.description !== "undefined"
            ? sanitizeText(payload.description, "Project description")
            : "";

    let adminIds = dedupeIds(payload.admins || []);
    if (actor.role !== "super_admin") {
        adminIds = dedupeIds([...adminIds, actor._id]);
    } else if (adminIds.length === 0) {
        adminIds = [actor._id.toString()];
    }

    const memberIds = dedupeIds(payload.members || []);
    await validateProjectUsers({ adminIds, memberIds });

    return projectRepository.createProject({
        name,
        description,
        status: payload.status || "Active",
        admins: adminIds,
        members: memberIds,
        createdBy: actor._id,
        startDate: payload.startDate || new Date(),
        endDate: payload.endDate || null,
    });
};

const updateProject = async (projectId, payload, actor) => {
    const existing = await projectRepository.getProjectById(projectId);
    if (!isProjectAdmin(existing, actor)) {
        throw ApiError.forbidden("Only a Super Admin or an Admin of this project can update it");
    }

    const updates = {};
    if (typeof payload.name !== "undefined") {
        const cleanName = sanitizeText(payload.name, "Project name");
        if (cleanName.length < 2) {
            throw ApiError.badRequest("Project name must be at least 2 characters");
        }
        updates.name = cleanName;
    }
    if (typeof payload.description !== "undefined") {
        updates.description = sanitizeText(payload.description, "Project description");
    }
    if (typeof payload.status !== "undefined") {
        updates.status = payload.status;
    }
    if (typeof payload.startDate !== "undefined") {
        updates.startDate = payload.startDate;
    }
    if (typeof payload.endDate !== "undefined") {
        updates.endDate = payload.endDate;
    }

    const nextStart = updates.startDate !== undefined ? updates.startDate : existing.startDate;
    const nextEnd = updates.endDate !== undefined ? updates.endDate : existing.endDate;
    if (nextStart && nextEnd && new Date(nextEnd) < new Date(nextStart)) {
        throw ApiError.badRequest("End date must be on or after start date");
    }

    if (Array.isArray(payload.admins)) {
        if (actor.role !== "super_admin") {
            throw ApiError.forbidden("Only Super Admins can change project admins");
        }
        updates.admins = dedupeIds(payload.admins);
    }

    if (Array.isArray(payload.members)) {
        updates.members = dedupeIds(payload.members);
    }

    await validateProjectUsers({
        adminIds: updates.admins || [],
        memberIds: updates.members || [],
    });

    return projectRepository.updateProjectById(projectId, updates);
};

const updateProjectMembers = async (projectId, { members, admins }, actor) => {
    const existing = await projectRepository.getProjectById(projectId);
    if (!isProjectAdmin(existing, actor)) {
        throw ApiError.forbidden("Only a Super Admin or an Admin of this project can manage its members");
    }

    const updates = {
        members: dedupeIds(members || []),
    };

    if (Array.isArray(admins)) {
        if (actor.role !== "super_admin") {
            throw ApiError.forbidden("Only Super Admins can change project admins");
        }
        updates.admins = dedupeIds(admins);
    }

    await validateProjectUsers({
        adminIds: updates.admins || [],
        memberIds: updates.members,
    });

    return projectRepository.updateProjectById(projectId, updates);
};

const deleteProject = async (projectId, actor) => {
    const existing = await projectRepository.getProjectById(projectId);
    if (!isProjectAdmin(existing, actor)) {
        throw ApiError.forbidden("Only a Super Admin or an Admin of this project can delete it");
    }

    return projectRepository.deleteProjectById(projectId);
};

export {
    getProjects,
    getProjectDetails,
    createProject,
    updateProject,
    updateProjectMembers,
    deleteProject,
    isProjectAdmin,
};

import * as timelineRepository from "../repositories/timelineRepository.js";
import * as taskRepository from "../repositories/taskRepository.js";
import * as userRepository from "../repositories/userRepository.js";
import { normalizeBifurcationInput } from "../utils/inputSecurity.js";
import { canManageAllTasks } from "../utils/taskHelpers.js";
import ApiError from "../utils/ApiError.js";

const buildDateRangeFilter = ({ startDate, endDate }) => {
    if (!startDate && !endDate) {
        return {};
    }

    const filter = {};
    if (startDate && endDate) {
        // Overlapping range: bifurcation starts on/before window end AND ends on/after window start
        filter.startDate = { $lte: new Date(endDate) };
        filter.endDate = { $gte: new Date(startDate) };
    } else if (startDate) {
        filter.endDate = { $gte: new Date(startDate) };
    } else if (endDate) {
        filter.startDate = { $lte: new Date(endDate) };
    }
    return filter;
};

const assertBifurcationOwnershipOrAdmin = (bifurcation, user, actionLabel) => {
    if (canManageAllTasks(user)) {
        return;
    }

    const ownerId = (bifurcation.member?._id || bifurcation.member)?.toString();
    if (ownerId !== user._id.toString()) {
        throw ApiError.forbidden(`Members can only ${actionLabel} their own timeline bifurcations`);
    }
};

const getTimeline = async (user, query = {}) => {
    const isManager = canManageAllTasks(user);
    const { startDate, endDate, memberId, taskId, status } = query;

    if (!isManager && memberId && memberId !== user._id.toString()) {
        throw ApiError.forbidden("Members can only view their own timeline bifurcations");
    }

    const filter = {
        ...buildDateRangeFilter({ startDate, endDate }),
    };

    if (!isManager) {
        filter.member = user._id;
    } else if (memberId) {
        filter.member = memberId;
    }

    if (taskId) {
        filter.task = taskId;
    }
    if (status) {
        filter.status = status;
    }

    const [bifurcations, contextData] = await Promise.all([
        timelineRepository.getBifurcations(filter),
        timelineRepository.getTimelineContextData(user, isManager),
    ]);

    return {
        bifurcations,
        tasks: contextData.tasks,
        members: contextData.members,
    };
};

const createBifurcation = async (payload, actor) => {
    const isManager = canManageAllTasks(actor);
    const normalized = normalizeBifurcationInput(payload);

    let targetMemberId = actor._id;
    if (normalized.memberId) {
        if (!isManager && normalized.memberId !== actor._id.toString()) {
            throw ApiError.forbidden("Members can only add bifurcations to their own timeline");
        }
        targetMemberId = normalized.memberId;
    }

    const [task, targetUsers] = await Promise.all([
        taskRepository.getTaskById(normalized.taskId),
        userRepository.getUsersByIds([targetMemberId]),
    ]);

    if (!task) {
        throw ApiError.notFound("Referenced task not found");
    }

    const targetUser = targetUsers[0];
    if (!targetUser) {
        throw ApiError.notFound("Target member not found");
    }

    if (actor.role === "admin" && targetUser.role === "super_admin") {
        throw ApiError.forbidden("Admins cannot manage bifurcations for super admins");
    }

    if (!isManager) {
        const isAssigned = task.assignedTo.some(
            (u) => (u._id || u).toString() === actor._id.toString()
        );
        if (!isAssigned) {
            throw ApiError.forbidden("You can only bifurcate tasks assigned to you");
        }
    }

    const startDate = new Date(normalized.startDate);
    const endDate = new Date(normalized.endDate);
    if (endDate < startDate) {
        throw ApiError.badRequest("End date cannot be before start date");
    }

    return timelineRepository.createBifurcation({
        task: task._id,
        member: targetUser._id,
        createdBy: actor._id,
        title: normalized.title,
        notes: normalized.notes || "",
        startDate,
        endDate,
        plannedHours: normalized.plannedHours ?? 2,
        status: normalized.status || "Planned",
    });
};

const updateBifurcation = async (id, payload, actor) => {
    const bifurcation = await timelineRepository.getBifurcationById(id);
    if (!bifurcation) {
        throw ApiError.notFound("Timeline bifurcation not found");
    }

    assertBifurcationOwnershipOrAdmin(bifurcation, actor, "update");

    const isManager = canManageAllTasks(actor);
    const normalized = normalizeBifurcationInput(payload);

    if (normalized.memberId) {
        const currentMemberId = (bifurcation.member?._id || bifurcation.member)?.toString();
        if (!isManager && normalized.memberId !== actor._id.toString()) {
            throw ApiError.forbidden("Members cannot reassign bifurcations to another member");
        }
        if (normalized.memberId !== currentMemberId) {
            const targetUsers = await userRepository.getUsersByIds([normalized.memberId]);
            const targetUser = targetUsers[0];
            if (!targetUser) {
                throw ApiError.notFound("Target member not found");
            }
            if (actor.role === "admin" && targetUser.role === "super_admin") {
                throw ApiError.forbidden("Admins cannot reassign bifurcations to super admins");
            }
            bifurcation.member = targetUser._id;
        }
    }

    if (normalized.taskId) {
        const task = await taskRepository.getTaskById(normalized.taskId);
        if (!task) {
            throw ApiError.notFound("Referenced task not found");
        }
        if (!isManager) {
            const isAssigned = task.assignedTo.some(
                (u) => (u._id || u).toString() === actor._id.toString()
            );
            if (!isAssigned) {
                throw ApiError.forbidden("You can only link tasks assigned to you");
            }
        }
        bifurcation.task = task._id;
    }

    if (typeof normalized.title !== "undefined") {
        bifurcation.title = normalized.title;
    }
    if (typeof normalized.notes !== "undefined") {
        bifurcation.notes = normalized.notes;
    }
    if (typeof normalized.plannedHours !== "undefined") {
        bifurcation.plannedHours = normalized.plannedHours;
    }
    if (typeof normalized.status !== "undefined") {
        bifurcation.status = normalized.status;
    }

    const nextStartDate = normalized.startDate ? new Date(normalized.startDate) : bifurcation.startDate;
    const nextEndDate = normalized.endDate ? new Date(normalized.endDate) : bifurcation.endDate;
    if (nextEndDate < nextStartDate) {
        throw ApiError.badRequest("End date cannot be before start date");
    }

    bifurcation.startDate = nextStartDate;
    bifurcation.endDate = nextEndDate;

    return timelineRepository.updateBifurcation(bifurcation);
};

const deleteBifurcation = async (id, actor) => {
    const bifurcation = await timelineRepository.getBifurcationById(id);
    if (!bifurcation) {
        throw ApiError.notFound("Timeline bifurcation not found");
    }

    assertBifurcationOwnershipOrAdmin(bifurcation, actor, "delete");

    await timelineRepository.deleteBifurcation(id);
    return { deleted: true, id };
};

export {
    getTimeline,
    createBifurcation,
    updateBifurcation,
    deleteBifurcation,
};

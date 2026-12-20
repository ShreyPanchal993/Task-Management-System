import crypto from "crypto";
import bcrypt from "bcryptjs";
import * as userRepository from "../repositories/userRepository.js";
import * as emailService from "./emailService.js";
import { normalizeUserInput } from "../utils/inputSecurity.js";
import { encryptInviteCode, hashInviteCode } from "../utils/inviteSecurity.js";
import ApiError from "../utils/ApiError.js";

const INVITE_EXPIRY_HOURS = 24;
const INVITE_EXPIRY_MS = INVITE_EXPIRY_HOURS * 60 * 60 * 1000;

const getUsers = async () => {
    const users = await userRepository.getUsers();
    return users;
};

const getUserById = async (userId) => {
    const user = await userRepository.getUserById(userId);
    return user;
};

const updateUserRole = async (actor, userId, role) => {
    const targetUser = await userRepository.getUserById(userId);

    if (targetUser.role === "super_admin") {
        throw ApiError.forbidden("Super admin role cannot be modified");
    }

    if (targetUser._id.toString() === actor.id.toString()) {
        throw ApiError.badRequest("You cannot change your own role");
    }

    return userRepository.updateUserRole(userId, role);
};

const getUserAnalytics = async (userId) => {
    return userRepository.getUserAnalytics(userId);
};

const inviteUser = async (actor, payload) => {
    const requestedRole = payload.role || "member";
    if (requestedRole === "admin" && actor.role !== "super_admin") {
        throw ApiError.forbidden("Only Super Admins can invite Admin users");
    }

    const normalized = normalizeUserInput({
        name: payload.name,
        email: payload.email,
    });

    const existingUser = await userRepository.findUserByEmailForInvite(normalized.email);
    if (existingUser && existingUser.inviteStatus !== "pending") {
        throw ApiError.conflict("A user with this email already exists");
    }

    let targetUserId = existingUser?._id;
    if (!targetUserId) {
        const placeholderPassword = await bcrypt.hash(crypto.randomBytes(32).toString("hex"), 10);
        const createdUser = await userRepository.createPendingInvitedUser({
            name: normalized.name,
            email: normalized.email,
            role: requestedRole,
            placeholderPassword,
            invitedBy: actor.id,
        });
        targetUserId = createdUser._id;
    }

    const expiresAt = new Date(Date.now() + INVITE_EXPIRY_MS);
    const inviteCode = encryptInviteCode({
        userId: targetUserId,
        email: normalized.email,
        role: requestedRole,
        exp: expiresAt.getTime(),
    });
    const inviteTokenHash = hashInviteCode(inviteCode);

    const invitedUser = await userRepository.updateUserInviteState(targetUserId, {
        name: normalized.name,
        role: requestedRole,
        invitedBy: actor.id,
        inviteTokenHash,
        inviteExpiresAt: expiresAt,
    });

    let emailSent;
    try {
        const mailResult = await emailService.sendMemberInviteEmail({
            recipient: invitedUser,
            inviterName: actor.name,
            role: requestedRole,
            inviteCode,
            expiresInHours: INVITE_EXPIRY_HOURS,
        });
        emailSent = Boolean(mailResult && !mailResult.skipped);
    } catch {
        emailSent = false;
    }

    return {
        user: {
            ...invitedUser,
            pendingTasks: 0,
            inProgressTasks: 0,
            blockedTasks: 0,
            completedTasks: 0,
            overdueTasks: 0,
            activeTasks: 0,
            activeEstimatedHours: 0,
            workloadLevel: "Light",
        },
        emailSent,
    };
};

export {getUsers, getUserById, updateUserRole, getUserAnalytics, inviteUser};

import bcrypt from "bcryptjs";
import { generateSecret, generateURI, verifySync } from "otplib";
import QRCode from "qrcode";
import * as tokens from "./tokenService.js";
import * as authRepository from "../repositories/authRepository.js";
import { normalizeProfileUpdateInput, normalizeUserInput } from "../utils/inputSecurity.js";
import {
    decryptMfaSecret,
    encryptMfaSecret,
    generateBackupCodes,
    hashBackupCode,
    normalizeBackupCode,
} from "../utils/mfaSecurity.js";
import {
    decryptInviteCode,
    verifyInviteCodeHash,
} from "../utils/inviteSecurity.js";
import ApiError from "../utils/ApiError.js";

const registerUser = async (userDetails) => {
    const { password, ...restUserDetails } = userDetails;
    const normalizedUser = normalizeUserInput(restUserDetails);
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await authRepository.registerUser({
        ...normalizedUser,
        password: hashedPassword,
        role: "member",
    });

    const accessToken = tokens.generateToken(user.id);
    const refreshToken = tokens.generateRefreshToken(user.id);

    await tokens.saveRefreshToken(user.id, refreshToken);

    return { user, accessToken, refreshToken };
};

const MAX_LOGIN_ATTEMPTS = 4;
const LOCK_DURATION_MS = 15 * 60 * 1000;
const MFA_ISSUER = "Trackora";

const buildSanitizedUser = (userDoc) => ({
    id: userDoc._id,
    name: userDoc.name,
    email: userDoc.email,
    role: userDoc.role,
    profilePicture: userDoc.profilePicture,
    emailPreferences: userDoc.emailPreferences,
    mfaEnabled: Boolean(userDoc.mfaEnabled),
});

const verifyTotpCode = (encryptedSecret, rawCode, lastUsedStep = null) => {
    const cleanCode = String(rawCode || "").trim().replace(/\s+/g, "");
    if (!/^\d{6}$/.test(cleanCode)) {
        return { valid: false, timeStep: null };
    }

    const secret = decryptMfaSecret(encryptedSecret);
    const result = verifySync({ secret, token: cleanCode, epochTolerance: 30 });
    if (!result?.valid) {
        return { valid: false, timeStep: null };
    }

    if (
        lastUsedStep !== null &&
        lastUsedStep !== undefined &&
        typeof result.timeStep === "number" &&
        result.timeStep <= lastUsedStep
    ) {
        return { valid: false, timeStep: null };
    }

    return { valid: true, timeStep: result.timeStep ?? null };
};

const assertMfaNotLocked = (userDoc, now) => {
    const mfaLockUntilMs = userDoc.mfaLockUntil ? new Date(userDoc.mfaLockUntil).getTime() : 0;

    if (mfaLockUntilMs > now) {
        const remainingMinutes = Math.max(1, Math.ceil((mfaLockUntilMs - now) / (60 * 1000)));
        throw ApiError.locked(
            `Too many failed MFA attempts. Try again in ${remainingMinutes} minute${remainingMinutes === 1 ? "" : "s"}.`
        );
    }

    return mfaLockUntilMs > 0 ? 0 : userDoc.mfaFailedAttempts || 0;
};

const recordFailedMfaAttempt = async (userId, currentMfaAttempts, now) => {
    const nextAttempts = currentMfaAttempts + 1;
    if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
        await authRepository.updateUserMfaState(userId, {
            mfaFailedAttempts: nextAttempts,
            mfaLockUntil: new Date(now + LOCK_DURATION_MS),
        });
        throw ApiError.locked("Too many failed MFA attempts. Try again in 15 minutes.");
    }

    await authRepository.updateUserMfaState(userId, {
        mfaFailedAttempts: nextAttempts,
        mfaLockUntil: null,
    });

    const remainingAttempts = MAX_LOGIN_ATTEMPTS - nextAttempts;
    throw ApiError.unauthorized(
        `Invalid authentication code. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining.`
    );
};

const loginUser = async (email, password, deviceInfo) => {
    const normalizedEmail = email?.trim().toLowerCase();
    const userDoc = await authRepository.findUserByEmail(normalizedEmail);

    if (!userDoc) {
        throw ApiError.unauthorized("Invalid email or password");
    }

    if (userDoc.inviteStatus === "pending") {
        throw ApiError.forbidden("Please accept your email invitation to activate your account before signing in.");
    }

    const now = Date.now();
    const lockUntilMs = userDoc.lockUntil ? new Date(userDoc.lockUntil).getTime() : 0;

    if (lockUntilMs > now) {
        const remainingMinutes = Math.max(1, Math.ceil((lockUntilMs - now) / (60 * 1000)));
        throw ApiError.locked(
            `Account temporarily locked due to ${MAX_LOGIN_ATTEMPTS} failed login attempts. Try again in ${remainingMinutes} minute${remainingMinutes === 1 ? "" : "s"}.`
        );
    }

    const currentAttempts = lockUntilMs > 0 ? 0 : userDoc.failedLoginAttempts || 0;
    const isMatch = await bcrypt.compare(password, userDoc.password);

    if (!isMatch) {
        const nextAttempts = currentAttempts + 1;

        if (nextAttempts >= MAX_LOGIN_ATTEMPTS) {
            await authRepository.updateLoginSecurityState(userDoc._id, {
                failedLoginAttempts: nextAttempts,
                lockUntil: new Date(now + LOCK_DURATION_MS),
            });
            throw ApiError.locked(
                `Account temporarily locked due to ${MAX_LOGIN_ATTEMPTS} failed login attempts. Try again in 15 minutes.`
            );
        }

        await authRepository.updateLoginSecurityState(userDoc._id, {
            failedLoginAttempts: nextAttempts,
            lockUntil: null,
        });

        const remainingAttempts = MAX_LOGIN_ATTEMPTS - nextAttempts;
        throw ApiError.unauthorized(
            `Invalid email or password. ${remainingAttempts} attempt${remainingAttempts === 1 ? "" : "s"} remaining.`
        );
    }

    if ((userDoc.failedLoginAttempts || 0) > 0 || userDoc.lockUntil) {
        await authRepository.updateLoginSecurityState(userDoc._id, {
            failedLoginAttempts: 0,
            lockUntil: null,
        });
    }

    if (userDoc.mfaEnabled && userDoc.mfaSecretEncrypted) {
        const mfaToken = tokens.generateMfaChallengeToken(userDoc._id);
        return { mfaRequired: true, mfaToken };
    }

    const user = buildSanitizedUser(userDoc);
    const accessToken = tokens.generateToken(user.id);
    const refreshToken = tokens.generateRefreshToken(user.id);

    await tokens.saveRefreshToken(user.id, refreshToken, deviceInfo);

    return { mfaRequired: false, user, accessToken, refreshToken };
}

const getUserProfile = async (userId) => {
    const user = await authRepository.getUserProfile(userId);
    return user;
};

const updateUserProfile = async (userId, userData) => {
    const { name, email, profilePicture, emailPreferences, currentPassword, newPassword } = userData;

    const updatedData = normalizeProfileUpdateInput({ name, email, profilePicture, emailPreferences });

    if (newPassword) {
        const user = await authRepository.getUserWithPassword(userId);
        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            throw ApiError.badRequest("Current password is incorrect.");
        }
        const salt = await bcrypt.genSalt(10);
        updatedData.password = await bcrypt.hash(newPassword, salt);
    }

    const user = await authRepository.updateUserProfileById(userId, updatedData);
    return user;
};

const logoutUser = async (refreshToken) => {
    await tokens.deleteRefreshToken(refreshToken);
};

const logoutAllDevices = async (userId) => {
    await tokens.deleteAllUserTokens(userId);
};

const refreshAccessToken = async (refreshToken) => {
    const { decoded } = await tokens.verifyRefreshToken(refreshToken);
    
    await tokens.deleteRefreshToken(refreshToken);
    const newRefreshToken = tokens.generateRefreshToken(decoded.id);
    await tokens.saveRefreshToken(decoded.id, newRefreshToken);
    
    return { accessToken: tokens.generateToken(decoded.id), refreshToken: newRefreshToken };
};

const setupMfa = async (userId) => {
    const userDoc = await authRepository.findUserByIdWithMfa(userId);
    if (!userDoc) {
        throw ApiError.notFound("User not found");
    }

    if (userDoc.mfaEnabled) {
        throw ApiError.badRequest("Two-factor authentication is already enabled");
    }

    const secret = generateSecret();
    const mfaPendingSecretEncrypted = encryptMfaSecret(secret);

    await authRepository.updateUserMfaState(userId, { mfaPendingSecretEncrypted });

    const otpauthUrl = generateURI({
        issuer: MFA_ISSUER,
        label: userDoc.email,
        secret,
    });
    const qrCodeDataUrl = await QRCode.toDataURL(otpauthUrl);

    return {
        qrCodeDataUrl,
        manualEntryKey: secret,
    };
};

const enableMfa = async (userId, code) => {
    const userDoc = await authRepository.findUserByIdWithMfa(userId);
    if (!userDoc) {
        throw ApiError.notFound("User not found");
    }

    if (userDoc.mfaEnabled) {
        throw ApiError.badRequest("Two-factor authentication is already enabled");
    }

    if (!userDoc.mfaPendingSecretEncrypted) {
        throw ApiError.badRequest("Please initialize MFA setup before verifying");
    }

    const totpCheck = verifyTotpCode(userDoc.mfaPendingSecretEncrypted, code);
    if (!totpCheck.valid) {
        throw ApiError.badRequest("Invalid verification code. Please check your authenticator app and try again.");
    }

    const { plainCodes, hashedCodes } = generateBackupCodes(8);

    await authRepository.updateUserMfaState(userId, {
        mfaEnabled: true,
        mfaSecretEncrypted: userDoc.mfaPendingSecretEncrypted,
        mfaPendingSecretEncrypted: null,
        mfaBackupCodes: hashedCodes,
        mfaFailedAttempts: 0,
        mfaLockUntil: null,
        mfaLastUsedStep: totpCheck.timeStep,
    });

    return {
        mfaEnabled: true,
        backupCodes: plainCodes,
    };
};

const disableMfa = async (userId, currentPassword, code) => {
    const userDoc = await authRepository.findUserByIdWithMfa(userId);
    if (!userDoc) {
        throw ApiError.notFound("User not found");
    }

    if (!userDoc.mfaEnabled || !userDoc.mfaSecretEncrypted) {
        throw ApiError.badRequest("Two-factor authentication is not enabled");
    }

    const now = Date.now();
    const currentMfaAttempts = assertMfaNotLocked(userDoc, now);

    const isPasswordValid = await bcrypt.compare(currentPassword, userDoc.password);
    if (!isPasswordValid) {
        throw ApiError.unauthorized("Invalid password");
    }

    const totpCheck = verifyTotpCode(userDoc.mfaSecretEncrypted, code, userDoc.mfaLastUsedStep);
    let isBackupValid = false;

    if (!totpCheck.valid) {
        const normalizedInput = normalizeBackupCode(code);
        if (normalizedInput.length >= 6) {
            const consumedDoc = await authRepository.consumeMfaBackupCode(userId, hashBackupCode(code));
            isBackupValid = Boolean(consumedDoc);
        }
    }

    if (!totpCheck.valid && !isBackupValid) {
        await recordFailedMfaAttempt(userId, currentMfaAttempts, now);
    }

    await authRepository.updateUserMfaState(userId, {
        mfaEnabled: false,
        mfaSecretEncrypted: null,
        mfaPendingSecretEncrypted: null,
        mfaBackupCodes: [],
        mfaFailedAttempts: 0,
        mfaLockUntil: null,
        mfaLastUsedStep: null,
    });

    return { mfaEnabled: false };
};

const verifyMfaLogin = async (mfaToken, code, deviceInfo) => {
    const decoded = tokens.verifyMfaChallengeToken(mfaToken);
    const userDoc = await authRepository.findUserByIdWithMfa(decoded.id);

    if (!userDoc || !userDoc.mfaEnabled || !userDoc.mfaSecretEncrypted) {
        throw ApiError.unauthorized("Invalid MFA challenge");
    }

    const now = Date.now();
    const currentMfaAttempts = assertMfaNotLocked(userDoc, now);
    const totpCheck = verifyTotpCode(userDoc.mfaSecretEncrypted, code, userDoc.mfaLastUsedStep);

    let usedBackupCode = false;
    if (!totpCheck.valid) {
        const normalizedInput = normalizeBackupCode(code);
        if (normalizedInput.length >= 6) {
            const consumedDoc = await authRepository.consumeMfaBackupCode(
                userDoc._id,
                hashBackupCode(code)
            );
            usedBackupCode = Boolean(consumedDoc);
        }
    }

    if (!totpCheck.valid && !usedBackupCode) {
        await recordFailedMfaAttempt(userDoc._id, currentMfaAttempts, now);
    }

    if (totpCheck.valid) {
        await authRepository.updateUserMfaState(userDoc._id, {
            mfaFailedAttempts: 0,
            mfaLockUntil: null,
            ...(totpCheck.timeStep !== null && { mfaLastUsedStep: totpCheck.timeStep }),
        });
    }

    const user = buildSanitizedUser(userDoc);
    const accessToken = tokens.generateToken(user.id);
    const refreshToken = tokens.generateRefreshToken(user.id);

    await tokens.saveRefreshToken(user.id, refreshToken, deviceInfo);

    return {
        user,
        accessToken,
        refreshToken,
        usedBackupCode,
    };
};

const validateInviteAndGetUser = async (code) => {
    let decoded;
    try {
        decoded = decryptInviteCode(code);
    } catch {
        throw ApiError.badRequest("Invalid or tampered invitation code");
    }

    if (decoded.exp <= Date.now()) {
        throw ApiError.badRequest("Invitation code has expired. Please ask an admin to resend your invitation.");
    }

    const userDoc = await authRepository.findUserByIdWithMfa(decoded.userId);
    if (
        !userDoc ||
        userDoc.inviteStatus !== "pending" ||
        userDoc.email !== decoded.email ||
        !userDoc.inviteExpiresAt ||
        new Date(userDoc.inviteExpiresAt).getTime() <= Date.now() ||
        !verifyInviteCodeHash(code, userDoc.inviteTokenHash)
    ) {
        throw ApiError.badRequest("Invitation code is invalid, already used, or expired.");
    }

    return userDoc;
};

const validateInviteCode = async (code) => {
    const userDoc = await validateInviteAndGetUser(code);
    return {
        valid: true,
        email: userDoc.email,
        name: userDoc.name,
        role: userDoc.role,
    };
};

const acceptInvite = async ({ code, password, name }, deviceInfo) => {
    const userDoc = await validateInviteAndGetUser(code);

    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const normalizedName = name
        ? normalizeUserInput({ name, email: userDoc.email }).name
        : userDoc.name;

    const updatedUserDoc = await authRepository.updateUserMfaState(userDoc._id, {
        name: normalizedName,
        password: hashedPassword,
        inviteStatus: "active",
        inviteTokenHash: null,
        inviteExpiresAt: null,
        failedLoginAttempts: 0,
        lockUntil: null,
    });

    const user = buildSanitizedUser(updatedUserDoc || userDoc);
    const accessToken = tokens.generateToken(user.id);
    const refreshToken = tokens.generateRefreshToken(user.id);

    await tokens.saveRefreshToken(user.id, refreshToken, deviceInfo);

    return { user, accessToken, refreshToken };
};

export {
    registerUser,
    loginUser,
    setupMfa,
    enableMfa,
    disableMfa,
    verifyMfaLogin,
    validateInviteCode,
    acceptInvite,
    getUserProfile,
    updateUserProfile,
    logoutUser,
    logoutAllDevices,
    refreshAccessToken,
};

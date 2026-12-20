import User from "../models/User.js";
import bcrypt from "bcryptjs";
import ApiError from "../utils/ApiError.js";

const registerUser = async (userDetails) => {
    const { name, email, password, profilePicture, role } = userDetails;
    const existingUser = await User.findOne({ email }).select("inviteStatus").lean();

    if (existingUser) {
        if (existingUser.inviteStatus === "pending") {
            throw ApiError.conflict(
                "An invitation is already pending for this email. Please check your inbox and use your invitation link to activate your account."
            );
        }
        throw ApiError.conflict("User already exists with this email");
    }

    const user = await User.create({
        name,
        email,
        password,
        profilePicture,
        role,
    });

    return {
        id: user._id,
        name: user.name,
        email: user.email,
        profilePicture: user.profilePicture,
        role: user.role,
        emailPreferences: user.emailPreferences,
        mfaEnabled: Boolean(user.mfaEnabled),
    };
};

const findUserByEmail = async (email) => {
    return User.findOne({ email });
};

const updateLoginSecurityState = async (userId, { failedLoginAttempts, lockUntil }) => {
    return User.findByIdAndUpdate(
        userId,
        { $set: { failedLoginAttempts, lockUntil } },
        { new: true }
    );
};

const loginUser = async (email, password) => {
    const user = await User.findOne({ email });

    if (!user) {
        throw ApiError.unauthorized("Invalid email or password");
    }

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
        throw ApiError.unauthorized("Invalid email or password");
    }

    return {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
        emailPreferences: user.emailPreferences,
    };
};

const findUserByIdWithMfa = async (userId) => {
    return User.findById(userId);
};

const updateUserMfaState = async (userId, updateFields) => {
    return User.findByIdAndUpdate(
        userId,
        { $set: updateFields },
        { new: true }
    );
};

const consumeMfaBackupCode = async (userId, hashedCode) => {
    return User.findOneAndUpdate(
        { _id: userId, mfaBackupCodes: hashedCode },
        {
            $pull: { mfaBackupCodes: hashedCode },
            $set: { mfaFailedAttempts: 0, mfaLockUntil: null },
        },
        { new: true }
    );
};

const getUserProfile = async (userId) => {
    // A profile is a client-facing DTO, not a raw MongoDB document.
    const user = await User.findById(userId)
        .select("name email profilePicture role emailPreferences mfaEnabled -_id")
        .lean();

    if (!user) {
        throw ApiError.notFound("User not found");
    }

    return user;
};

const updateUserProfileById = async (userId, updateData) => {
    const user = await User.findByIdAndUpdate(userId, updateData, {
        new: true,
        runValidators: true,
    })
        .select("name email profilePicture role emailPreferences mfaEnabled -_id")
        .lean();

    if (!user) {
        throw ApiError.notFound("User not found");
    }

    return user;
};

const getUserWithPassword = async (userId) => {
    const user = await User.findById(userId);

    if (!user) {
        throw ApiError.notFound("User not found");
    }

    return user;
};

export {
    registerUser,
    loginUser,
    findUserByEmail,
    findUserByIdWithMfa,
    updateLoginSecurityState,
    updateUserMfaState,
    consumeMfaBackupCode,
    getUserProfile,
    getUserWithPassword,
    updateUserProfileById,
};

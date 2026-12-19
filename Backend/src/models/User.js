import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
    {
        name:{
            type: String,
            required: true
        },
        email:{
            type: String,
            required: true,
            unique: true
        },
        password: {
            type: String,
            required: true
        },
        profilePicture: {
            type: String,
            default: ""
        },
        role: {
            type: String,
            enum: ["super_admin", "admin", "member"],
            default: "member"
        },
        emailPreferences: {
            assignments: { type: Boolean, default: true },
            blockers: { type: Boolean, default: true },
            dueReminders: { type: Boolean, default: true },
        },
        failedLoginAttempts: {
            type: Number,
            default: 0,
        },
        lockUntil: {
            type: Date,
            default: null,
        },
        mfaEnabled: {
            type: Boolean,
            default: false,
        },
        mfaSecretEncrypted: {
            type: String,
            default: null,
        },
        mfaPendingSecretEncrypted: {
            type: String,
            default: null,
        },
        mfaBackupCodes: {
            type: [String],
            default: [],
        },
        mfaFailedAttempts: {
            type: Number,
            default: 0,
        },
        mfaLockUntil: {
            type: Date,
            default: null,
        },
        mfaLastUsedStep: {
            type: Number,
            default: null,
        },
    },{
        timestamps: true
    },
);

const User = mongoose.model("User", userSchema);

export default User;

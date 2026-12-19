import React, { useContext, useState } from "react";
import toast from "react-hot-toast";
import { LuCopy, LuShieldCheck } from "react-icons/lu";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS } from "../utils/apiPaths";
import { UserContext } from "../context/userContext";

const MfaSettingsSection = () => {
    const { user, updateUser } = useContext(UserContext);
    const [isExpanded, setIsExpanded] = useState(false);
    const [isLoading, setIsLoading] = useState(false);
    const [setupData, setSetupData] = useState(null);
    const [verificationCode, setVerificationCode] = useState("");
    const [backupCodes, setBackupCodes] = useState([]);
    const [disablePassword, setDisablePassword] = useState("");
    const [disableCode, setDisableCode] = useState("");
    const [mfaError, setMfaError] = useState("");

    const mfaEnabled = Boolean(user?.mfaEnabled);

    const handleStartSetup = async () => {
        setMfaError("");
        setIsLoading(true);
        try {
            const response = await axiosInstance.post(API_PATHS.AUTH.MFA_SETUP);
            setSetupData(response.data.data);
            setVerificationCode("");
            setBackupCodes([]);
        } catch (err) {
            setMfaError(err.response?.data?.message || "Failed to initialize MFA setup.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleEnableMfa = async () => {
        if (!/^\d{6}$/.test(verificationCode.trim())) {
            setMfaError("Enter the 6-digit code from your authenticator app.");
            return;
        }

        setMfaError("");
        setIsLoading(true);
        try {
            const response = await axiosInstance.post(API_PATHS.AUTH.MFA_ENABLE, {
                code: verificationCode.trim(),
            });
            const { backupCodes: codes } = response.data.data;
            setBackupCodes(codes || []);
            setSetupData(null);
            setVerificationCode("");
            updateUser({ ...user, mfaEnabled: true });
            toast.success("Two-factor authentication enabled");
        } catch (err) {
            setMfaError(err.response?.data?.message || "Invalid verification code.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleDisableMfa = async () => {
        if (!disablePassword || !disableCode.trim()) {
            setMfaError("Enter your current password and a 6-digit code or backup code.");
            return;
        }

        setMfaError("");
        setIsLoading(true);
        try {
            await axiosInstance.post(API_PATHS.AUTH.MFA_DISABLE, {
                currentPassword: disablePassword,
                code: disableCode.trim(),
            });
            setDisablePassword("");
            setDisableCode("");
            setBackupCodes([]);
            updateUser({ ...user, mfaEnabled: false });
            toast.success("Two-factor authentication disabled");
        } catch (err) {
            setMfaError(err.response?.data?.message || "Could not disable two-factor authentication.");
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopyText = async (text, label) => {
        try {
            await navigator.clipboard.writeText(text);
            toast.success(`${label} copied`);
        } catch {
            toast.error("Copy failed");
        }
    };

    return (
        <div className="border-t soft-divider mt-4 pt-4">
            <button
                type="button"
                onClick={() => {
                    setIsExpanded((prev) => !prev);
                    setMfaError("");
                }}
                className="w-full flex items-center justify-between px-4 py-3 rounded-2xl border cursor-pointer bg-slate-100/70 dark:bg-slate-800/70 border-slate-200/80 dark:border-slate-700/80"
            >
                <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center bg-primary/10 dark:bg-primary/20">
                        <LuShieldCheck className="w-4 h-4 text-primary" />
                    </div>
                    <div className="text-left">
                        <div className="flex items-center gap-2">
                            <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                                Two-Factor Authentication
                            </p>
                            <span
                                className={`text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                    mfaEnabled
                                        ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                                        : "bg-slate-500/15 text-slate-500 dark:text-slate-400"
                                }`}
                            >
                                {mfaEnabled ? "Enabled" : "Off"}
                            </span>
                        </div>
                        <p className="text-xs text-slate-400 dark:text-slate-400">
                            Protect your account with an authenticator app
                        </p>
                    </div>
                </div>

                <svg
                    className={`w-4 h-4 text-slate-400 dark:text-slate-400 transition-transform duration-200 ${
                        isExpanded ? "rotate-180" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                >
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
                </svg>
            </button>

            {isExpanded && (
                <div
                    className="mt-3 rounded-2xl border p-4 space-y-3"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                >
                    {backupCodes.length > 0 && (
                        <div className="space-y-3">
                            <div className="rounded-xl border border-amber-300/60 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30 p-3 text-xs text-amber-800 dark:text-amber-300">
                                Save these one-time backup codes in a safe place. Each code can only be used once if you lose access to your authenticator app.
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                                {backupCodes.map((code) => (
                                    <div
                                        key={code}
                                        className="rounded-xl border px-3 py-2 text-center font-mono text-xs font-semibold text-slate-800 dark:text-slate-100"
                                        style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                                    >
                                        {code}
                                    </div>
                                ))}
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    onClick={() => handleCopyText(backupCodes.join("\n"), "Backup codes")}
                                    className="btn-secondary flex-1 flex items-center justify-center gap-1.5 text-xs"
                                >
                                    <LuCopy className="w-3.5 h-3.5" />
                                    Copy All Codes
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setBackupCodes([])}
                                    className="btn-primary flex-1 text-xs"
                                >
                                    Done
                                </button>
                            </div>
                        </div>
                    )}

                    {!mfaEnabled && !setupData && backupCodes.length === 0 && (
                        <div className="space-y-3">
                            <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
                                Use Google Authenticator, Authy, Microsoft Authenticator, or 1Password to generate a 6-digit verification code whenever you sign in.
                            </p>
                            <button
                                type="button"
                                disabled={isLoading}
                                onClick={handleStartSetup}
                                className="btn-primary text-xs disabled:opacity-50"
                            >
                                {isLoading ? "Generating QR Code..." : "Set Up Authenticator App"}
                            </button>
                        </div>
                    )}

                    {!mfaEnabled && setupData && (
                        <div className="space-y-3">
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                1. Scan this QR code with your authenticator app, or copy the setup key below.
                            </p>
                            <div className="flex flex-col items-center gap-2 rounded-2xl bg-white p-3 w-fit mx-auto border border-slate-200">
                                <img
                                    src={setupData.qrCodeDataUrl}
                                    alt="Trackora MFA QR Code"
                                    className="w-36 h-36"
                                />
                            </div>
                            <div className="flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs" style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}>
                                <code className="font-mono text-slate-700 dark:text-slate-200 truncate">
                                    {setupData.manualEntryKey}
                                </code>
                                <button
                                    type="button"
                                    onClick={() => handleCopyText(setupData.manualEntryKey, "Setup key")}
                                    className="text-primary hover:underline shrink-0 flex items-center gap-1 font-medium cursor-pointer"
                                >
                                    <LuCopy className="w-3.5 h-3.5" />
                                    Copy
                                </button>
                            </div>
                            <div>
                                <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                    2. Enter the 6-digit code to confirm
                                </label>
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    maxLength={6}
                                    value={verificationCode}
                                    onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, ""))}
                                    placeholder="000000"
                                    className="form-input mt-0 font-mono tracking-[0.35em] text-center"
                                />
                            </div>
                            <div className="flex gap-2">
                                <button
                                    type="button"
                                    disabled={isLoading}
                                    onClick={handleEnableMfa}
                                    className="btn-primary flex-1 text-xs disabled:opacity-50"
                                >
                                    {isLoading ? "Verifying..." : "Verify & Enable"}
                                </button>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSetupData(null);
                                        setVerificationCode("");
                                        setMfaError("");
                                    }}
                                    className="btn-secondary flex-1 text-xs"
                                >
                                    Cancel
                                </button>
                            </div>
                        </div>
                    )}

                    {mfaEnabled && backupCodes.length === 0 && (
                        <div className="space-y-3">
                            <p className="text-xs text-slate-600 dark:text-slate-300">
                                Two-factor authentication is active on your account. To disable it, confirm your password and a current 6-digit code (or backup code).
                            </p>
                            <input
                                type="password"
                                value={disablePassword}
                                onChange={(e) => setDisablePassword(e.target.value)}
                                placeholder="Current password"
                                className="form-input mt-0"
                            />
                            <input
                                type="text"
                                value={disableCode}
                                onChange={(e) => setDisableCode(e.target.value)}
                                placeholder="6-digit code or backup code (XXXX-XXXX)"
                                className="form-input mt-0 font-mono"
                            />
                            <button
                                type="button"
                                disabled={isLoading}
                                onClick={handleDisableMfa}
                                className="w-full rounded-2xl border border-red-300 dark:border-red-800/80 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-100 dark:hover:bg-red-950/60 transition cursor-pointer disabled:opacity-50"
                            >
                                {isLoading ? "Disabling..." : "Disable Two-Factor Authentication"}
                            </button>
                        </div>
                    )}

                    {mfaError && (
                        <div className="flex items-center gap-2 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400 text-xs rounded-2xl px-3 py-2">
                            <span>!</span> {mfaError}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default MfaSettingsSection;

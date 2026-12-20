import React, { useContext, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { HiCheckCircle } from "react-icons/hi";
import { LuArrowLeft, LuEye, LuEyeOff, LuShieldCheck } from "react-icons/lu";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { UserContext } from "../../context/userContext";
import useServerStatus from "../../utils/useServerStatus";
import ThemeToggle from "../../components/ThemeToggle";

const extractInviteCodeFromUrl = () => {
    const hash = window.location.hash || "";
    if (hash.startsWith("#")) {
        const hashParams = new URLSearchParams(hash.slice(1));
        const fromHash = hashParams.get("code");
        if (fromHash) return fromHash;
    }

    const queryParams = new URLSearchParams(window.location.search || "");
    return queryParams.get("code") || "";
};

const AcceptInvite = () => {
    const [initialUrlCode] = useState(() => extractInviteCodeFromUrl());
    const [code, setCode] = useState(initialUrlCode);
    const [hasUrlCode] = useState(Boolean(initialUrlCode));
    const [inviteInfo, setInviteInfo] = useState(null);
    const [validating, setValidating] = useState(Boolean(initialUrlCode));
    const [name, setName] = useState("");
    const [password, setPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);

    const { updateUser } = useContext(UserContext);
    const navigate = useNavigate();
    useServerStatus();

    const validateCode = async (targetCode) => {
        const trimmed = targetCode.trim();
        if (!trimmed) {
            setError("Please enter your invitation code.");
            return;
        }

        setError("");
        setValidating(true);
        try {
            const response = await axiosInstance.post(API_PATHS.AUTH.VALIDATE_INVITE, {
                code: trimmed,
            });
            const data = response.data?.data;
            setInviteInfo(data);
            if (data?.name) {
                setName(data.name);
            }
        } catch (err) {
            setInviteInfo(null);
            setError(err.response?.data?.message || "Invalid or expired invitation code.");
        } finally {
            setValidating(false);
        }
    };

    useEffect(() => {
        if (!initialUrlCode) return undefined;

        // Scrub token from address bar & browser history immediately
        window.history.replaceState({}, document.title, window.location.pathname);

        let active = true;
        axiosInstance
            .post(API_PATHS.AUTH.VALIDATE_INVITE, { code: initialUrlCode.trim() })
            .then((response) => {
                if (!active) return;
                const data = response.data?.data;
                setInviteInfo(data);
                if (data?.name) {
                    setName(data.name);
                }
            })
            .catch((err) => {
                if (!active) return;
                setInviteInfo(null);
                setError(err.response?.data?.message || "Invalid or expired invitation code.");
            })
            .finally(() => {
                if (active) setValidating(false);
            });

        return () => {
            active = false;
        };
    }, [initialUrlCode]);

    const handleAcceptInvite = async (e) => {
        e.preventDefault();

        if (!code.trim()) {
            setError("Invitation code is required.");
            return;
        }

        if (!name.trim() || name.trim().length < 2) {
            setError("Please enter your full name (at least 2 characters).");
            return;
        }

        if (password.length < 8) {
            setError("Password must be at least 8 characters long.");
            return;
        }

        if (password !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }

        setError("");
        setIsSubmitting(true);
        try {
            const response = await axiosInstance.post(API_PATHS.AUTH.ACCEPT_INVITE, {
                code: code.trim(),
                name: name.trim(),
                password,
            });

            const { user } = response.data.data;
            toast.success("Account activated! Welcome to Trackora.");
            if (user) {
                updateUser(user);
                navigate(
                    user.role === "admin" || user.role === "super_admin"
                        ? "/admin/dashboard"
                        : "/user/dashboard"
                );
            }
        } catch (err) {
            setError(err.response?.data?.message || "Could not accept invitation.");
        } finally {
            setIsSubmitting(false);
        }
    };

    return (
        <div className="auth-shell">
            <div className="auth-frame relative z-10">
                <div className="flex flex-col lg:flex-row">
                    <div className="auth-brand-panel">
                        <div className="relative z-10">
                            <div className="flex items-center gap-3 mb-7">
                                <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center">
                                    <HiCheckCircle className="text-2xl" />
                                </div>
                                <div>
                                    <p className="text-xs uppercase tracking-[0.28em] text-white/70">Trackora</p>
                                    <h1 className="text-2xl font-semibold tracking-tight">Workspace Invitation</h1>
                                </div>
                            </div>

                            <h2 className="text-3xl lg:text-4xl font-semibold leading-tight max-w-sm">
                                Activate your encrypted invitation.
                            </h2>
                            <p className="text-white/78 mt-4 max-w-md leading-6 text-sm lg:text-base">
                                Your invitation token is verified securely on the server over encrypted POST before you set your password and join your team.
                            </p>
                        </div>
                    </div>

                    <div className="auth-form-panel flex items-center">
                        <div className="w-full max-w-md mx-auto">
                            <div className="mb-7 flex items-center justify-between">
                                <Link
                                    to="/login"
                                    className="inline-flex items-center gap-2 text-sm font-medium text-slate-500 dark:text-slate-400 transition hover:-translate-x-0.5 hover:text-slate-900 dark:hover:text-white"
                                >
                                    <span className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-200 dark:border-slate-700 bg-white/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shadow-sm">
                                        <LuArrowLeft className="text-base" />
                                    </span>
                                    Back to Sign In
                                </Link>
                                <ThemeToggle />
                            </div>

                            <p className="soft-label">Account Activation</p>
                            <h3 className="text-3xl font-semibold text-slate-900 dark:text-white mt-2">
                                Accept Invitation
                            </h3>
                            <p className="text-slate-500 dark:text-slate-400 mt-2 mb-5">
                                {inviteInfo
                                    ? "Your invitation has been verified. Choose a password to activate your account."
                                    : "Verify your invitation and choose a password."}
                            </p>

                            {inviteInfo && (
                                <div className="mb-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-700 dark:text-emerald-300 flex items-center gap-2.5">
                                    <LuShieldCheck className="w-4 h-4 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="font-semibold truncate">
                                            Verified for {inviteInfo.email}
                                        </p>
                                        <p className="opacity-85 capitalize">
                                            Assigned role: {inviteInfo.role?.replace("_", " ")}
                                        </p>
                                    </div>
                                </div>
                            )}

                            <form onSubmit={handleAcceptInvite} className="space-y-3.5">
                                {!hasUrlCode && !inviteInfo && (
                                    <div>
                                        <div className="flex items-center justify-between mb-1.5">
                                            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                                                Invitation Code
                                            </label>
                                            <button
                                                type="button"
                                                disabled={validating}
                                                onClick={() => validateCode(code)}
                                                className="text-xs font-medium text-primary hover:underline cursor-pointer disabled:opacity-50"
                                            >
                                                {validating ? "Verifying..." : "Verify Code"}
                                            </button>
                                        </div>
                                        <input
                                            className="form-input mt-0 font-mono text-xs"
                                            placeholder="Paste your invitation token"
                                            type="password"
                                            autoComplete="off"
                                            value={code}
                                            onChange={(e) => {
                                                setCode(e.target.value);
                                                setInviteInfo(null);
                                            }}
                                        />
                                    </div>
                                )}

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        Full Name
                                    </label>
                                    <input
                                        className="form-input mt-0"
                                        placeholder="Your full name"
                                        type="text"
                                        value={name}
                                        onChange={(e) => setName(e.target.value)}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        New Password
                                    </label>
                                    <div className="password-input-shell mt-0">
                                        <input
                                            className="form-input password-input mt-0"
                                            placeholder="Min. 8 characters"
                                            type={showPassword ? "text" : "password"}
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                        />
                                        <button
                                            type="button"
                                            className="password-toggle-btn"
                                            onClick={() => setShowPassword((prev) => !prev)}
                                            aria-label={showPassword ? "Hide password" : "Show password"}
                                        >
                                            {showPassword ? <LuEye /> : <LuEyeOff />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                                        Confirm Password
                                    </label>
                                    <input
                                        className="form-input mt-0"
                                        placeholder="Re-enter password"
                                        type="password"
                                        value={confirmPassword}
                                        onChange={(e) => setConfirmPassword(e.target.value)}
                                    />
                                </div>

                                {error && (
                                    <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-600 dark:text-red-400">
                                        {error}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={isSubmitting || validating}
                                    className="btn-primary disabled:opacity-50 disabled:cursor-not-allowed"
                                >
                                    {isSubmitting ? "Activating Account..." : "Activate & Sign In"}
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AcceptInvite;

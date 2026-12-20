import React from "react";
import {
    LuArrowLeft,
    LuCalendarClock,
    LuCircleCheckBig,
    LuClock,
    LuExternalLink,
    LuShieldCheck,
    LuTrendingUp,
    LuTriangleAlert,
} from "react-icons/lu";
import Avatar from "./Avatar";
import LoadingSpinner from "./LoadingSpinner";

const WORKLOAD_BADGE = {
    Light: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400 border-emerald-500/25",
    Balanced: "bg-amber-500/12 text-amber-600 dark:text-amber-400 border-amber-500/25",
    Heavy: "bg-rose-500/12 text-rose-600 dark:text-rose-400 border-rose-500/25",
};

const STATUS_BADGE = {
    Pending: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    "In Progress": "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    Blocked: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    Completed: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    Planned: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
    Done: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
};

const formatDate = (value) => {
    if (!value) return "—";
    return new Date(value).toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
};

const UserAnalyticsView = ({
    onBack,
    loading,
    error,
    analytics,
    selectedSummary,
    onOpenTasks,
}) => {
    const person = analytics?.user || selectedSummary;
    const kpis = analytics?.kpis;
    const priority = analytics?.priorityBreakdown || { High: 0, Medium: 0, Low: 0 };
    const totalTasks = kpis?.totalTasks || 0;

    return (
        <div className="space-y-5 animate-slide-down">
            {/* Top Action Bar */}
            <div className="flex items-center justify-between gap-3">
                <button
                    type="button"
                    onClick={onBack}
                    aria-label="Back to Team Members"
                    className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/40 transition cursor-pointer"
                    style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                >
                    <LuArrowLeft className="w-4 h-4" />
                    <span>Back to Team Members</span>
                </button>

                {person && (
                    <button
                        type="button"
                        onClick={() => onOpenTasks(person, "All")}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/40 transition cursor-pointer"
                        style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                    >
                        View All Tasks
                        <LuExternalLink className="w-3.5 h-3.5" />
                    </button>
                )}
            </div>

            {loading ? (
                <LoadingSpinner className="py-24" />
            ) : error ? (
                <div className="rounded-2xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
                    {error}
                </div>
            ) : analytics ? (
                <>
                    {/* Hero Member Card + Integrated KPI Strip (matches Dashboard Overview rhythm) */}
                    <div
                        className="rounded-3xl border p-5 sm:p-6 space-y-6"
                        style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                    >
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-center gap-4 min-w-0">
                                <Avatar
                                    src={person?.profilePicture}
                                    name={person?.name}
                                    className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                                    fallbackClassName="w-14 h-14 rounded-2xl flex items-center justify-center text-lg font-semibold bg-primary/15 text-primary shrink-0"
                                />

                                <div className="min-w-0">
                                    <p className="soft-label">Member Analytics</p>
                                    <div className="flex flex-wrap items-center gap-2 mt-1">
                                        <h2 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-white truncate">
                                            {person?.name || "Team Member"}
                                        </h2>
                                        <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-primary/12 text-primary capitalize">
                                            {person?.role?.replace("_", " ") || "member"}
                                        </span>
                                        {kpis?.workloadLevel && (
                                            <span
                                                className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full border ${
                                                    WORKLOAD_BADGE[kpis.workloadLevel] || WORKLOAD_BADGE.Light
                                                }`}
                                            >
                                                {kpis.workloadLevel} Load
                                            </span>
                                        )}
                                        {person?.mfaEnabled && (
                                            <span className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                                                <LuShieldCheck className="w-3 h-3" />
                                                2FA
                                            </span>
                                        )}
                                    </div>
                                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                        {person?.email}
                                    </p>
                                </div>
                            </div>

                            <div
                                className="rounded-2xl border px-4 py-3 flex items-center gap-4 shrink-0"
                                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                            >
                                <div>
                                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Total Assigned</p>
                                    <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                                        {kpis.totalTasks} {kpis.totalTasks === 1 ? "task" : "tasks"}
                                    </p>
                                </div>
                                <div className="h-8 w-px bg-slate-200 dark:bg-slate-700/80" />
                                <div>
                                    <p className="text-[11px] uppercase tracking-wider text-slate-400">Timeline</p>
                                    <p className="text-xl font-semibold tabular-nums text-slate-900 dark:text-white">
                                        {kpis.timelineSliceCount} {kpis.timelineSliceCount === 1 ? "slice" : "slices"}
                                    </p>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
                            <KpiTile
                                icon={LuCircleCheckBig}
                                label="Completion Rate"
                                value={`${kpis.completionRate}%`}
                                sub={`${kpis.completedTasks} of ${kpis.totalTasks} completed`}
                                barClass="bg-emerald-500"
                                valueClass="text-emerald-600 dark:text-emerald-400"
                            />
                            <KpiTile
                                icon={LuTrendingUp}
                                label="Avg Progress"
                                value={`${kpis.avgProgress}%`}
                                sub="Across assigned tasks"
                                barClass="bg-primary"
                                valueClass="text-primary"
                            />
                            <KpiTile
                                icon={LuTriangleAlert}
                                label="Active / Overdue"
                                value={`${kpis.activeTasks}`}
                                sub={`${kpis.overdueTasks} overdue · ${kpis.blockedTasks} blocked`}
                                barClass={kpis.overdueTasks > 0 ? "bg-rose-500" : "bg-sky-500"}
                                valueClass={
                                    kpis.overdueTasks > 0
                                        ? "text-rose-600 dark:text-rose-400"
                                        : "text-slate-900 dark:text-white"
                                }
                            />
                            <KpiTile
                                icon={LuClock}
                                label="Planned Capacity"
                                value={`${kpis.activeEstimatedHours}h`}
                                sub={`${kpis.plannedTimelineHours}h on timeline`}
                                barClass="bg-amber-500"
                                valueClass="text-amber-600 dark:text-amber-400"
                            />
                        </div>
                    </div>

                    {/* Status & Priority Breakdown */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div
                            className="rounded-2xl border p-5 space-y-3.5"
                            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                        >
                            <p className="soft-label">Task Status Breakdown</p>
                            <div className="grid grid-cols-2 gap-2.5">
                                {[
                                    { label: "Pending", dot: "bg-amber-500", count: kpis.pendingTasks, status: "Pending" },
                                    { label: "In Progress", dot: "bg-sky-500", count: kpis.inProgressTasks, status: "In Progress" },
                                    { label: "Blocked", dot: "bg-rose-500", count: kpis.blockedTasks, status: "Blocked" },
                                    { label: "Completed", dot: "bg-emerald-500", count: kpis.completedTasks, status: "Completed" },
                                ].map((item) => (
                                    <button
                                        key={item.label}
                                        type="button"
                                        onClick={() => onOpenTasks(person, item.status)}
                                        className="flex items-center justify-between rounded-xl border px-3.5 py-3 text-left hover:border-primary/40 transition cursor-pointer"
                                        style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                                    >
                                        <span className="inline-flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-slate-300">
                                            <span className={`w-2 h-2 rounded-full ${item.dot}`} />
                                            {item.label}
                                        </span>
                                        <span className="text-base font-semibold tabular-nums text-slate-900 dark:text-white">
                                            {item.count}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </div>

                        <div
                            className="rounded-2xl border p-5 space-y-3.5"
                            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                        >
                            <p className="soft-label">Priority Distribution</p>
                            <div className="space-y-3">
                                {[
                                    { key: "High", bar: "bg-rose-500", count: priority.High || 0 },
                                    { key: "Medium", bar: "bg-amber-500", count: priority.Medium || 0 },
                                    { key: "Low", bar: "bg-emerald-500", count: priority.Low || 0 },
                                ].map((row) => {
                                    const pct = totalTasks > 0 ? Math.round((row.count / totalTasks) * 100) : 0;
                                    return (
                                        <div key={row.key} className="space-y-1.5">
                                            <div className="flex items-center justify-between text-xs">
                                                <span className="text-slate-600 dark:text-slate-300">
                                                    {row.key} Priority
                                                </span>
                                                <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                                                    {row.count} ({pct}%)
                                                </span>
                                            </div>
                                            <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                                                <div className={`h-full rounded-full ${row.bar}`} style={{ width: `${pct}%` }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    {/* Attention / Risk Tasks */}
                    {analytics.attentionTasks?.length > 0 && (
                        <div
                            className="rounded-2xl border p-5 space-y-3"
                            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                        >
                            <p className="soft-label text-rose-500 dark:text-rose-400">
                                Overdue &amp; Blocked Attention ({analytics.attentionTasks.length})
                            </p>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                                {analytics.attentionTasks.map((task) => (
                                    <div
                                        key={task._id}
                                        className="rounded-xl border px-4 py-3 flex items-start justify-between gap-3"
                                        style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                                    >
                                        <div className="min-w-0">
                                            <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                {task.title}
                                            </p>
                                            {task.blockerReason && (
                                                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 line-clamp-2">
                                                    Blocker: {task.blockerReason}
                                                </p>
                                            )}
                                        </div>
                                        <div className="text-right shrink-0">
                                            <span
                                                className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                                    STATUS_BADGE[task.status] || "bg-slate-500/12 text-slate-500"
                                                }`}
                                            >
                                                {task.status}
                                            </span>
                                            <p className="text-[11px] tabular-nums text-slate-400 mt-1">
                                                Due {formatDate(task.dueDate)}
                                            </p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Recent Tasks & Timeline Slices */}
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        <div
                            className="rounded-2xl border p-5 space-y-3"
                            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                        >
                            <p className="soft-label">Recent Assigned Tasks</p>
                            {analytics.recentTasks?.length === 0 ? (
                                <p className="text-xs text-slate-400 py-4 text-center">No tasks assigned yet.</p>
                            ) : (
                                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                                    {analytics.recentTasks.map((task) => (
                                        <div key={task._id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                    {task.title}
                                                </p>
                                                <p className="text-[11px] text-slate-400 mt-0.5">
                                                    {task.priority} · Due {formatDate(task.dueDate)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2.5 shrink-0">
                                                <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                                                    {task.progress}%
                                                </span>
                                                <span
                                                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                                        STATUS_BADGE[task.status] || "bg-slate-500/12 text-slate-500"
                                                    }`}
                                                >
                                                    {task.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div
                            className="rounded-2xl border p-5 space-y-3"
                            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                        >
                            <div className="flex items-center gap-2">
                                <LuCalendarClock className="w-4 h-4 text-primary" />
                                <p className="soft-label">Timeline Bifurcation Slices</p>
                            </div>
                            {analytics.timelineSlices?.length === 0 ? (
                                <p className="text-xs text-slate-400 py-4 text-center">No timeline slices scheduled yet.</p>
                            ) : (
                                <div className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                                    {analytics.timelineSlices.map((slice) => (
                                        <div key={slice._id} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                                            <div className="min-w-0">
                                                <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                                                    {slice.title}
                                                </p>
                                                <p className="text-[11px] text-slate-400 truncate mt-0.5">
                                                    {slice.taskTitle} · {formatDate(slice.startDate)} – {formatDate(slice.endDate)}
                                                </p>
                                            </div>
                                            <div className="flex items-center gap-2 shrink-0">
                                                <span className="text-xs font-semibold tabular-nums text-slate-700 dark:text-slate-200">
                                                    {slice.plannedHours}h
                                                </span>
                                                <span
                                                    className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${
                                                        STATUS_BADGE[slice.status] || "bg-slate-500/12 text-slate-500"
                                                    }`}
                                                >
                                                    {slice.status}
                                                </span>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </>
            ) : null}
        </div>
    );
};

const KpiTile = ({ icon: Icon, label, value, sub, barClass, valueClass }) => (
    <div
        className="relative rounded-2xl border p-4 pl-5 overflow-hidden"
        style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
    >
        <div className={`absolute left-0 top-3 bottom-3 w-1 rounded-r-full ${barClass}`} />
        <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                {label}
            </span>
            <Icon className={`w-4 h-4 ${valueClass}`} />
        </div>
        <p className={`text-2xl font-semibold tabular-nums mt-1 ${valueClass}`}>{value}</p>
        <p className="text-xs text-slate-400 truncate mt-0.5">{sub}</p>
    </div>
);

export default UserAnalyticsView;

import React from 'react';
import { useNavigate } from 'react-router-dom';
import moment from 'moment';
import {
    LuTriangleAlert,
    LuArrowUpRight,
    LuCircleCheck,
    LuClock,
    LuShieldAlert,
} from 'react-icons/lu';
import AvatarGroup from '../AvatarGroup';
import { getPriorityBadgeClass, getRiskBadgeMeta } from '../../utils/taskHelpers';

const ExecutionRiskPanel = ({ riskSummary = {}, attentionTasks = [], emptySubtext }) => {
    const navigate = useNavigate();
    const {
        blockedCount = 0,
        overdueCount = 0,
        dueSoonAtRiskCount = 0,
        staleCount = 0,
        totalAtRiskCount = 0,
    } = riskSummary;

    const summaryPills = [
        {
            label: "Blocked",
            count: blockedCount,
            className: "text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800/70",
        },
        {
            label: "Overdue",
            count: overdueCount,
            className: "text-red-700 dark:text-red-300 bg-red-100/80 dark:bg-red-950/60 border-red-200 dark:border-red-800/70",
        },
        {
            label: "Slipping",
            count: dueSoonAtRiskCount,
            className: "text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border-amber-200 dark:border-amber-800/70",
        },
        {
            label: "Stale",
            count: staleCount,
            className: "text-slate-700 dark:text-slate-300 bg-slate-200/70 dark:bg-slate-800 border-slate-300/70 dark:border-slate-700",
        },
    ];

    return (
        <div className="card my-4 md:my-6 animate-slide-up stagger-2">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
                <div>
                    <div className="flex items-center gap-2">
                        <p className="soft-label">Execution Risk Radar</p>
                        {totalAtRiskCount > 0 ? (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/70 tabular-nums">
                                <LuTriangleAlert className="text-xs" />
                                {totalAtRiskCount} need attention
                            </span>
                        ) : (
                            <span className="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70">
                                <LuCircleCheck className="text-xs" />
                                Healthy flow
                            </span>
                        )}
                    </div>
                    <h5 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                        Blockers, Overdue & At-Risk Work
                    </h5>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {summaryPills.map((pill) => (
                        <div
                            key={pill.label}
                            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold tabular-nums ${pill.className}`}
                        >
                            <span>{pill.label}</span>
                            <span className="font-bold">{pill.count}</span>
                        </div>
                    ))}
                </div>
            </div>

            {attentionTasks.length === 0 ? (
                <div
                    className="mt-5 flex items-center gap-3 rounded-2xl border px-4 py-4 text-sm"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                >
                    <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 shrink-0">
                        <LuCircleCheck className="text-lg" />
                    </div>
                    <div>
                        <p className="font-semibold text-slate-800 dark:text-slate-100">
                            No blocked, overdue, or slipping tasks right now
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {emptySubtext || "Tasks flagged as blocked, past due, or stalling near deadlines will surface here automatically."}
                        </p>
                    </div>
                </div>
            ) : (
                <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
                    {attentionTasks.map((task) => {
                        const riskMeta = getRiskBadgeMeta(task.riskType);
                        return (
                            <button
                                key={task._id}
                                type="button"
                                onClick={() => navigate(`/user/task-details/${task._id}`)}
                                className={`group text-left rounded-2xl border border-l-[4px] ${riskMeta.accentBorder} p-3.5 transition-all duration-200 hover:-translate-y-0.5 cursor-pointer flex flex-col justify-between gap-2.5`}
                                style={{
                                    background: "var(--surface-2)",
                                    borderColor: "var(--border-soft)",
                                }}
                            >
                                <div>
                                    <div className="flex items-start justify-between gap-2">
                                        <div className="flex flex-wrap items-center gap-1.5">
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${riskMeta.className}`}>
                                                {task.riskType === "blocked" ? (
                                                    <LuShieldAlert className="text-[11px]" />
                                                ) : (
                                                    <LuClock className="text-[11px]" />
                                                )}
                                                {riskMeta.label}
                                            </span>
                                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getPriorityBadgeClass(task.priority)}`}>
                                                {task.priority}
                                            </span>
                                        </div>

                                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 group-hover:text-primary transition-colors shrink-0">
                                            Inspect <LuArrowUpRight className="text-xs" />
                                        </span>
                                    </div>

                                    <p className="mt-2 text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-1">
                                        {task.title}
                                    </p>
                                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-300 line-clamp-2">
                                        {task.riskLabel}
                                    </p>
                                </div>

                                <div className="flex items-center justify-between gap-2 pt-2 border-t" style={{ borderColor: "var(--border-soft)" }}>
                                    <div className="flex items-center gap-2 min-w-0">
                                        <AvatarGroup
                                            avatars={task.assignedTo?.map((u) => ({ src: u.profilePicture, name: u.name })) || []}
                                            maxVisible={3}
                                            avatarClassName="w-6 h-6"
                                        />
                                        <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                            {task.progress ?? 0}% done
                                        </span>
                                    </div>

                                    <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 tabular-nums shrink-0">
                                        Due {task.dueDate ? moment(task.dueDate).format("DD MMM") : "N/A"}
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default ExecutionRiskPanel;

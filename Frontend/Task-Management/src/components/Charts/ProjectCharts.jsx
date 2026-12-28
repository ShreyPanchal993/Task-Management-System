import React from "react";
import {
    BarChart,
    Bar,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
    ResponsiveContainer,
    Cell,
} from "recharts";

const truncateName = (name = "", max = 16) =>
    name.length > max ? `${name.slice(0, max - 1)}…` : name;

const BreakdownTooltip = ({ active, payload }) => {
    if (!active || !payload || payload.length === 0) return null;
    const row = payload[0].payload;

    return (
        <div className="bg-white dark:bg-slate-800 shadow-lg rounded-2xl p-3 border border-slate-200 dark:border-slate-700 text-xs space-y-1.5 min-w-[170px]">
            <p className="font-semibold text-slate-900 dark:text-slate-100">{row.fullName}</p>
            <div className="space-y-1">
                {payload.map((entry) => (
                    <div key={entry.dataKey} className="flex items-center justify-between gap-4">
                        <span className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                            <span
                                className="w-2 h-2 rounded-full"
                                style={{ backgroundColor: entry.color }}
                            />
                            {entry.name}
                        </span>
                        <span className="font-semibold tabular-nums text-slate-900 dark:text-slate-100">
                            {entry.value}
                        </span>
                    </div>
                ))}
            </div>
        </div>
    );
};

const CompletionTooltip = ({ active, payload }) => {
    if (!active || !payload || payload.length === 0) return null;
    const row = payload[0].payload;

    return (
        <div className="bg-white dark:bg-slate-800 shadow-lg rounded-2xl p-3 border border-slate-200 dark:border-slate-700 text-xs space-y-1 min-w-[170px]">
            <p className="font-semibold text-slate-900 dark:text-slate-100">{row.fullName}</p>
            <p className="text-slate-500 dark:text-slate-400">
                Status: <span className="font-medium text-slate-800 dark:text-slate-200">{row.status}</span>
            </p>
            <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                Completion:{" "}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                    {row.completionRate}% ({row.completedTasks}/{row.totalTasks})
                </span>
            </p>
            <p className="text-slate-500 dark:text-slate-400 tabular-nums">
                Team: <span className="font-medium text-slate-800 dark:text-slate-200">{row.memberCount} members</span>
            </p>
        </div>
    );
};

export const ProjectTaskBreakdownChart = ({ projects = [], onProjectClick }) => {
    const data = projects.slice(0, 8).map((p) => ({
        _id: p._id,
        name: truncateName(p.name, 14),
        fullName: p.name,
        Completed: p.taskStats?.completedTasks || 0,
        "In Progress": p.taskStats?.inProgressTasks || 0,
        Pending: p.taskStats?.pendingTasks || 0,
        Blocked: p.taskStats?.blockedTasks || 0,
    }));

    return (
        <div className="mt-4">
            <ResponsiveContainer width="100%" height={280}>
                <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" vertical={false} />
                    <XAxis
                        dataKey="name"
                        tick={{ fontSize: 11, fill: "#94A3B8" }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        allowDecimals={false}
                        tick={{ fontSize: 11, fill: "#94A3B8" }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip content={<BreakdownTooltip />} cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} />
                    <Legend wrapperStyle={{ fontSize: 11, paddingTop: 8 }} iconType="circle" />
                    <Bar
                        dataKey="Completed"
                        stackId="tasks"
                        fill="#10B981"
                        radius={[0, 0, 0, 0]}
                        className="cursor-pointer"
                        onClick={(entry) => entry?._id && onProjectClick?.(entry._id)}
                    />
                    <Bar
                        dataKey="In Progress"
                        stackId="tasks"
                        fill="#0EA5E9"
                        className="cursor-pointer"
                        onClick={(entry) => entry?._id && onProjectClick?.(entry._id)}
                    />
                    <Bar
                        dataKey="Pending"
                        stackId="tasks"
                        fill="#F59E0B"
                        className="cursor-pointer"
                        onClick={(entry) => entry?._id && onProjectClick?.(entry._id)}
                    />
                    <Bar
                        dataKey="Blocked"
                        stackId="tasks"
                        fill="#F43F5E"
                        radius={[6, 6, 0, 0]}
                        className="cursor-pointer"
                        onClick={(entry) => entry?._id && onProjectClick?.(entry._id)}
                    />
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

export const ProjectCompletionChart = ({ projects = [], onProjectClick }) => {
    const data = projects.slice(0, 8).map((p) => ({
        _id: p._id,
        name: truncateName(p.name, 18),
        fullName: p.name,
        status: p.status,
        completionRate: p.taskStats?.completionRate || 0,
        completedTasks: p.taskStats?.completedTasks || 0,
        totalTasks: p.taskStats?.totalTasks || 0,
        memberCount: p.memberCount || 0,
    }));

    const getBarColor = (status) => {
        if (status === "Completed") return "#10B981";
        if (status === "On Hold") return "#F59E0B";
        if (status === "Archived") return "#64748B";
        return "#3B82F6";
    };

    return (
        <div className="mt-4">
            <ResponsiveContainer width="100%" height={280}>
                <BarChart
                    data={data}
                    layout="vertical"
                    margin={{ top: 8, right: 20, left: 10, bottom: 4 }}
                >
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.14)" horizontal={false} />
                    <XAxis
                        type="number"
                        domain={[0, 100]}
                        unit="%"
                        tick={{ fontSize: 11, fill: "#94A3B8" }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <YAxis
                        type="category"
                        dataKey="name"
                        width={125}
                        tick={{ fontSize: 11, fill: "#94A3B8" }}
                        axisLine={false}
                        tickLine={false}
                    />
                    <Tooltip content={<CompletionTooltip />} cursor={{ fill: "rgba(148, 163, 184, 0.08)" }} />
                    <Bar
                        dataKey="completionRate"
                        radius={[0, 8, 8, 0]}
                        barSize={18}
                        className="cursor-pointer"
                        onClick={(entry) => entry?._id && onProjectClick?.(entry._id)}
                    >
                        {data.map((entry) => (
                            <Cell key={entry._id} fill={getBarColor(entry.status)} />
                        ))}
                    </Bar>
                </BarChart>
            </ResponsiveContainer>
        </div>
    );
};

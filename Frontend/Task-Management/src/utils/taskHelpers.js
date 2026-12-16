export const getStatusBadgeClass = (status) => {
    switch (status) {
        case "In Progress":
            return "text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800";
        case "Blocked":
            return "text-rose-700 dark:text-rose-300 bg-rose-100/85 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800";
        case "Completed":
            return "text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800";
        default:
            return "text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800";
    }
};

export const getPriorityBadgeClass = (priority) => {
    switch (priority) {
        case "High":
            return "text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800";
        case "Medium":
            return "text-orange-700 dark:text-orange-300 bg-orange-100/80 dark:bg-orange-950/60 border border-orange-200 dark:border-orange-800";
        default:
            return "text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800";
    }
};

export const getWorkloadBadgeMeta = (workloadLevel = "Light") => {
    switch (workloadLevel) {
        case "Heavy":
            return {
                label: "Heavy load",
                shortLabel: "Heavy",
                className:
                    "text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80",
                dotClassName: "bg-rose-500",
            };
        case "Balanced":
            return {
                label: "Balanced load",
                shortLabel: "Balanced",
                className:
                    "text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80",
                dotClassName: "bg-amber-500",
            };
        default:
            return {
                label: "Light load",
                shortLabel: "Light",
                className:
                    "text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80",
                dotClassName: "bg-emerald-500",
            };
    }
};

export const getRiskBadgeMeta = (riskType) => {
    switch (riskType) {
        case "blocked":
            return {
                label: "Blocked",
                className:
                    "text-rose-700 dark:text-rose-300 bg-rose-100/85 dark:bg-rose-950/70 border border-rose-200 dark:border-rose-800/80",
                accentBorder: "border-l-rose-500",
            };
        case "overdue":
            return {
                label: "Overdue",
                className:
                    "text-red-700 dark:text-red-300 bg-red-100/85 dark:bg-red-950/70 border border-red-200 dark:border-red-800/80",
                accentBorder: "border-l-red-500",
            };
        case "due_soon":
            return {
                label: "Slipping Soon",
                className:
                    "text-amber-700 dark:text-amber-300 bg-amber-100/85 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800/80",
                accentBorder: "border-l-amber-500",
            };
        default:
            return {
                label: "Stale",
                className:
                    "text-slate-700 dark:text-slate-300 bg-slate-200/75 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700",
                accentBorder: "border-l-slate-400",
            };
    }
};

export const buildStatusTabs = (statusSummary = {}) => [
    { label: "All", count: statusSummary.all || 0 },
    { label: "Pending", count: statusSummary.pendingTasks || 0 },
    { label: "In Progress", count: statusSummary.inProgressTasks || 0 },
    { label: "Blocked", count: statusSummary.blockedTasks || 0 },
    { label: "Completed", count: statusSummary.completedTasks || 0 },
];

export const getBifurcationStatusClass = (status) => {
    switch (status) {
        case "In Progress":
            return "text-sky-700 dark:text-sky-300 bg-sky-100/80 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800/80";
        case "Blocked":
            return "text-rose-700 dark:text-rose-300 bg-rose-100/85 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800/80";
        case "Done":
            return "text-emerald-700 dark:text-emerald-300 bg-emerald-100/80 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/80";
        default:
            return "text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/80";
    }
};

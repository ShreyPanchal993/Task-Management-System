import React, { useContext, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Progress from '../Progress';
import AvatarGroup from '../AvatarGroup';
import { LuPaperclip, LuAlarmClock, LuShieldAlert, LuClock, LuEye } from 'react-icons/lu';
import moment from 'moment';
import axiosInstance from '../../utils/axiosInstance.js';
import { API_PATHS } from '../../utils/apiPaths.js';
import { UserContext } from '../../context/userContext';
import toast from 'react-hot-toast';
import { STATUS_DATA } from '../../utils/data.js';
import { getPriorityBadgeClass, getStatusBadgeClass } from '../../utils/taskHelpers.js';
import SelectDropdown from '../Inputs/SelectDropdown';

const TaskCard = ({
    _id,
    title,
    description,
    priority,
    status: initialStatus,
    progress: initialProgress,
    blockerReason,
    estimatedHours,
    project,
    startDate,
    createdAt,
    dueDate,
    assignedTo,
    attachmentCount,
    completedTodoCount,
    todoChecklist,
    onClick,
}) => {
    const { user } = useContext(UserContext);
    const navigate = useNavigate();
    const isAdmin = user?.role === "admin" || user?.role === "super_admin";

    const [status, setStatus] = useState(initialStatus);
    const [progress, setProgress] = useState(initialProgress);
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const isBlocked = status === "Blocked";
    const isOverdue =
        dueDate &&
        status !== "Completed" &&
        moment(dueDate).isBefore(moment(), "day");

    const hoursUntilDue = dueDate ? moment(dueDate).endOf("day").diff(moment(), "hours") : null;
    const isSlippingSoon =
        !isOverdue &&
        !isBlocked &&
        status !== "Completed" &&
        hoursUntilDue !== null &&
        hoursUntilDue <= 48 &&
        (progress || 0) < 60;

    const handleStatusChange = async (newStatus) => {
        if (newStatus === status || !_id) return;

        // Flagging a task as Blocked requires a blocker reason — send admin straight to the blocker modal
        if (newStatus === "Blocked" && !blockerReason) {
            navigate(`/user/task-details/${_id}?action=block`);
            return;
        }

        setUpdatingStatus(true);
        const prevStatus = status;
        const prevProgress = progress;

        setStatus(newStatus);
        if (newStatus === "Completed") setProgress(100);

        try {
            await axiosInstance.put(API_PATHS.TASKS.UPDATE_TASK_STATUS(_id), { status: newStatus });
            toast.success(`Status updated to ${newStatus}`);
        } catch (err) {
            setStatus(prevStatus);
            setProgress(prevProgress);
            toast.error(err.response?.data?.message || "Failed to update status.");
        } finally {
            setUpdatingStatus(false);
        }
    };

    const getAccentBorderClass = () => {
        if (isBlocked) return "border-rose-500";
        if (status === "In Progress") return "border-sky-500";
        if (status === "Completed") return "border-emerald-500";
        return "border-amber-500";
    };

    return (
        <div
            className="rounded-[26px] py-4 border cursor-pointer hover:-translate-y-1 transition-all duration-200 flex flex-col justify-between h-full"
            style={{
                background: "var(--card-bg)",
                borderColor: isBlocked
                    ? "rgba(244, 63, 94, 0.45)"
                    : isOverdue
                        ? "rgba(239, 68, 68, 0.45)"
                        : "var(--border-soft)",
                boxShadow: "var(--shadow-soft)",
            }}
            onClick={onClick}
        >
            <div>
                <div className="flex items-center gap-2 px-4 flex-wrap">
                    {isAdmin && _id ? (
                        <SelectDropdown
                            variant="badge"
                            stopPropagation
                            disabled={updatingStatus}
                            ariaLabel="Change status"
                            value={status}
                            onChange={handleStatusChange}
                            options={STATUS_DATA}
                            buttonClassName={getStatusBadgeClass(status)}
                        />
                    ) : (
                        <div className={`text-[11px] font-semibold ${getStatusBadgeClass(status)} px-3.5 py-1 rounded-full`}>
                            {status}
                        </div>
                    )}

                    <div className={`text-[11px] font-semibold ${getPriorityBadgeClass(priority)} px-3.5 py-1 rounded-full`}>
                        {priority} Priority
                    </div>

                    {project?.name && (
                        <div className="text-[11px] font-semibold px-3 py-1 rounded-full bg-primary/12 text-primary">
                            {project.name}
                        </div>
                    )}

                    {isOverdue && (
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900/60 px-2.5 py-1 rounded-full">
                            <LuAlarmClock className="text-xs" /> Overdue
                        </div>
                    )}

                    {isSlippingSoon && (
                        <div className="flex items-center gap-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 px-2.5 py-1 rounded-full">
                            <LuAlarmClock className="text-xs" /> Due Soon
                        </div>
                    )}
                </div>

                <div className={`px-4 border-l-[3px] mt-4 ${getAccentBorderClass()}`}>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 line-clamp-2">{title}</p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5 line-clamp-2 leading-[18px]">{description}</p>

                    {isBlocked && blockerReason && (
                        <div className="mt-2.5 flex items-start gap-2 rounded-xl border border-rose-200/80 dark:border-rose-900/60 bg-rose-50/80 dark:bg-rose-950/40 px-2.5 py-2">
                            <LuShieldAlert className="text-rose-600 dark:text-rose-400 text-sm shrink-0 mt-0.5" />
                            <p className="text-[11px] font-medium text-rose-700 dark:text-rose-300 line-clamp-2 leading-4">
                                {blockerReason}
                            </p>
                        </div>
                    )}

                    <p className="text-[13px] text-slate-600 dark:text-slate-300 font-medium mt-3 mb-2 leading-[18px] tabular-nums">
                        Task Done:{" "}
                        <span className="font-semibold text-slate-900 dark:text-slate-100">
                            {completedTodoCount} / {todoChecklist?.length || 0}
                        </span>
                    </p>
                    <Progress progress={progress} status={status} />
                </div>
            </div>

            <div className="px-4 mt-3">
                <div className="flex items-center justify-between my-1">
                    <div>
                        <label className="text-xs text-slate-500 dark:text-slate-400">Start Date</label>
                        <p className="text-[13px] font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                            {moment(startDate || createdAt).format("DD MMM YYYY")}
                        </p>
                    </div>
                    <div className="text-right">
                        <label className="text-xs text-slate-500 dark:text-slate-400">Due Date</label>
                        <p className={`text-[13px] font-semibold tabular-nums ${isOverdue ? "text-red-600 dark:text-red-400" : "text-slate-900 dark:text-slate-100"}`}>
                            {moment(dueDate).format("DD MMM YYYY")}
                        </p>
                    </div>
                </div>

                <div className="flex items-center justify-between gap-2 mt-3">
                    <AvatarGroup avatars={assignedTo || []} maxVisible={3} />

                    <div className="flex items-center gap-1.5">
                        {typeof estimatedHours === "number" && estimatedHours > 0 && (
                            <div
                                className="flex items-center gap-1 px-2.5 py-1 rounded-full border text-[11px] font-medium text-slate-700 dark:text-slate-200 tabular-nums"
                                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                                title="Estimated effort"
                            >
                                <LuClock className="text-xs text-slate-400" />
                                {estimatedHours}h
                            </div>
                        )}

                        {attachmentCount > 0 && (
                            <div
                                className="flex items-center gap-1.5 px-2.5 py-1 rounded-full border tabular-nums"
                                style={{ background: "rgba(40, 80, 217, 0.08)", borderColor: "var(--border-soft)" }}
                            >
                                <LuPaperclip className="text-primary text-xs" />
                                <span className="text-[11px] text-slate-900 dark:text-slate-100 font-medium">{attachmentCount}</span>
                            </div>
                        )}

                        {isAdmin && _id && (
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    navigate(`/user/task-details/${_id}`);
                                }}
                                className="flex items-center justify-center w-7 h-7 rounded-full border text-slate-500 dark:text-slate-300 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
                                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                                title="Inspect details, blockers & activity"
                                aria-label="Inspect task details"
                            >
                                <LuEye className="text-xs" />
                            </button>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default TaskCard;

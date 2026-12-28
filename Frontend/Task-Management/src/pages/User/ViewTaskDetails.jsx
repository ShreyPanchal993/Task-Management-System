import { useParams, useNavigate, useSearchParams } from 'react-router-dom'
import React, { useContext, useEffect, useState } from 'react'
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import moment from 'moment';
import AvatarGroup from '../../components/AvatarGroup';
import Avatar from '../../components/Avatar';
import Progress from '../../components/Progress';
import Modal from '../../components/Modal';
import {
  LuCircleCheck,
  LuClock,
  LuPencil,
  LuShieldAlert,
  LuSquareArrowOutUpRight,
  LuX,
} from 'react-icons/lu';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { UserContext } from '../../context/userContext';
import { getPriorityBadgeClass, getStatusBadgeClass } from '../../utils/taskHelpers';

const BLOCKER_PRESETS = [
  "Waiting on API / credentials",
  "Waiting on design or review",
  "Blocked by external dependency",
  "Needs requirement clarification",
];

const getActivityLabel = (action) => {
  switch (action) {
    case "blocked":
      return { label: "Blocked", className: "bg-rose-100/80 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300" };
    case "unblocked":
      return { label: "Unblocked", className: "bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300" };
    case "completed":
      return { label: "Completed", className: "bg-emerald-100/80 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300" };
    case "checklist_updated":
      return { label: "Progress", className: "bg-sky-100/80 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300" };
    case "status_changed":
      return { label: "Status", className: "bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300" };
    default:
      return { label: "Update", className: "bg-slate-200/70 dark:bg-slate-800 text-slate-700 dark:text-slate-300" };
  }
};

const ViewTaskDetails = () => {
  const { id } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useContext(UserContext);
  const isAdmin = user?.role === "admin" || user?.role === "super_admin";

  const [task, setTask] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isBlockerModalOpen, setIsBlockerModalOpen] = useState(false);
  const [blockerReasonInput, setBlockerReasonInput] = useState("");
  const [isSubmittingBlocker, setIsSubmittingBlocker] = useState(false);

  useEffect(() => {
    if (!id) return undefined;

    let active = true;
    axiosInstance
      .get(API_PATHS.TASKS.GET_TASK_BY_ID(id))
      .then((response) => {
        if (!active || !response.data?.data) return;
        const fetchedTask = response.data.data;
        setTask(fetchedTask);

        if (
          searchParams.get("action") === "block" &&
          fetchedTask.status !== "Completed" &&
          fetchedTask.status !== "Blocked"
        ) {
          setIsBlockerModalOpen(true);
          const nextParams = new URLSearchParams(searchParams);
          nextParams.delete("action");
          setSearchParams(nextParams, { replace: true });
        }
      })
      .catch((error) => {
        if (active) {
          toast.error(error.response?.data?.message || "Failed to load task details.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, searchParams, setSearchParams]);

  const updateTodoChecklist = async (index) => {
    const todoChecklist = (task?.todoChecklist || []).map((item, idx) =>
      idx === index ? { text: item.text, completed: !item.completed } : { text: item.text, completed: item.completed }
    );

    try {
      const response = await axiosInstance.put(API_PATHS.TASKS.UPDATE_TODO_CHECKLIST(id), {
        todoChecklist,
      });

      if (response.status === 200 && response.data?.data) {
        setTask(response.data.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to update checklist. Please try again.");
    }
  };

  const handleFlagBlocker = async (e) => {
    e.preventDefault();
    const trimmed = blockerReasonInput.trim();
    if (trimmed.length < 3) {
      toast.error("Please enter at least 3 characters describing the blocker.");
      return;
    }

    setIsSubmittingBlocker(true);
    try {
      const response = await axiosInstance.put(API_PATHS.TASKS.UPDATE_TASK_BLOCKER(id), {
        blocked: true,
        reason: trimmed,
      });
      if (response.data?.data) {
        setTask(response.data.data);
      }
      setBlockerReasonInput("");
      setIsBlockerModalOpen(false);
      toast.success("Task flagged as blocked.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to flag blocker.");
    } finally {
      setIsSubmittingBlocker(false);
    }
  };

  const handleResolveBlocker = async () => {
    setIsSubmittingBlocker(true);
    try {
      const response = await axiosInstance.put(API_PATHS.TASKS.UPDATE_TASK_BLOCKER(id), {
        blocked: false,
      });
      if (response.data?.data) {
        setTask(response.data.data);
      }
      toast.success("Blocker resolved — task resumed.");
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to resolve blocker.");
    } finally {
      setIsSubmittingBlocker(false);
    }
  };

  const handleLinkClick = (link) => {
    if (!/^https?:\/\/./.test(link)) {
      link = "https://" + link;
    }
    window.open(link, "_blank");
  };

  const isOverdue =
    task?.dueDate &&
    task?.status !== "Completed" &&
    moment(task.dueDate).isBefore(moment(), "day");

  const activityEntries = [...(task?.activityLog || [])].reverse();

  return (
    <DashboardLayout activeMenu={isAdmin ? "Manage Tasks" : "My Tasks"}>
      <div className="mt-5 mb-10">
        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : task ? (
          <div className="w-full max-w-4xl space-y-5 mt-4 animate-slide-down">
            <div className="form-card w-full">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="soft-label">Task Detail</p>
                  <h2 className="text-lg sm:text-xl md:text-2xl font-semibold text-slate-900 dark:text-slate-100 mt-1.5">
                    {task?.title}
                  </h2>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className={`text-[11px] sm:text-xs font-semibold ${getStatusBadgeClass(task?.status)} px-3.5 py-1 rounded-full`}>
                    {task?.status}
                  </div>

                  {task?.status !== "Completed" && task?.status !== "Blocked" && (
                    <button
                      type="button"
                      onClick={() => setIsBlockerModalOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 dark:border-rose-800/80 bg-rose-50/80 dark:bg-rose-950/40 px-3 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
                    >
                      <LuShieldAlert className="text-xs" />
                      Flag Blocker
                    </button>
                  )}

                  {isAdmin && (
                    <button
                      type="button"
                      onClick={() => navigate("/admin/create-task", { state: { taskId: task._id } })}
                      className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-primary hover:border-primary/40 transition-colors cursor-pointer"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                    >
                      <LuPencil className="text-xs" /> Edit
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => navigate(-1)}
                    className="w-8 h-8 flex items-center justify-center rounded-full hover:bg-white dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    aria-label="Close"
                  >
                    <LuX className="text-xl text-gray-600 dark:text-slate-300" />
                  </button>
                </div>
              </div>

              {/* Active Blocker Banner */}
              {task?.status === "Blocked" && (
                <div className="mt-4 rounded-2xl border border-rose-300/80 dark:border-rose-800/80 bg-rose-50/90 dark:bg-rose-950/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-xl bg-rose-100 dark:bg-rose-900/60 text-rose-600 dark:text-rose-300 flex items-center justify-center shrink-0">
                      <LuShieldAlert className="text-lg" />
                    </div>
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-rose-700 dark:text-rose-300">
                        Blocked {task?.blockedAt ? `· ${moment(task.blockedAt).fromNow()}` : ""}
                      </p>
                      <p className="text-sm font-medium text-rose-900 dark:text-rose-100 mt-0.5">
                        {task?.blockerReason || "Waiting on blocker resolution."}
                      </p>
                      {task?.blockedBy?.name && (
                        <p className="text-xs text-rose-700/80 dark:text-rose-300/80 mt-1">
                          Flagged by {task.blockedBy.name}
                        </p>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleResolveBlocker}
                    disabled={isSubmittingBlocker}
                    className="inline-flex items-center justify-center gap-1.5 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 text-xs font-semibold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
                  >
                    <LuCircleCheck className="text-sm" />
                    {isSubmittingBlocker ? "Resolving..." : "Resolve Blocker"}
                  </button>
                </div>
              )}

              <div className="mt-4">
                <InfoBox label="Description" value={task?.description} />
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-5">
                <div>
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Priority</label>
                  <div className="mt-1">
                    <span className={`inline-block rounded-full px-3 py-0.5 text-xs font-semibold ${getPriorityBadgeClass(task?.priority)}`}>
                      {task?.priority}
                    </span>
                  </div>
                </div>

                <div>
                  <InfoBox
                    label="Due Date"
                    value={
                      <span className={`tabular-nums ${isOverdue ? "text-rose-600 dark:text-rose-400 font-semibold" : ""}`}>
                        {task?.dueDate ? moment(task.dueDate).format("Do MMM YYYY") : "N/A"}
                        {isOverdue ? " (Overdue)" : ""}
                      </span>
                    }
                  />
                </div>

                <div>
                  <InfoBox
                    label="Estimated Effort"
                    value={
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <LuClock className="text-xs text-slate-400" />
                        {typeof task?.estimatedHours === "number" ? `${task.estimatedHours} hrs` : "Not set"}
                      </span>
                    }
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Assigned To</label>
                  <div className="mt-1">
                    <AvatarGroup
                      avatars={task?.assignedTo?.map((item) => ({ src: item.profilePicture, name: item.name })) || []}
                      maxVisible={5}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">
                    Completion Progress
                  </label>
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 tabular-nums">
                    {task?.progress || 0}%
                  </span>
                </div>
                <Progress progress={task?.progress || 0} status={task?.status} />
              </div>

              <div className="mt-5">
                <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Todo Checklist</label>

                <div className="mt-1">
                  {task?.todoChecklist?.map((item, index) => (
                    <TodoCheckList
                      key={`todo_${index}`}
                      text={item.text}
                      isChecked={item?.completed}
                      onCheck={() => updateTodoChecklist(index)}
                    />
                  ))}
                </div>
              </div>

              {task?.attachments?.length > 0 && (
                <div className="mt-4">
                  <label className="text-xs font-medium text-slate-500 dark:text-slate-400">Attachments</label>

                  {task?.attachments?.map((link, index) => (
                    <Attachments
                      key={`link_${index}`}
                      link={link}
                      index={index}
                      onClick={() => handleLinkClick(link)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Activity & Execution Log */}
            <div className="form-card w-full">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <p className="soft-label">Execution History</p>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    Activity Timeline
                  </h3>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                  {activityEntries.length} {activityEntries.length === 1 ? "event" : "events"}
                </span>
              </div>

              {activityEntries.length === 0 ? (
                <p className="text-xs text-slate-400 py-3">
                  Activity events (checklist updates, blocker flags, and status changes) will appear here.
                </p>
              ) : (
                <div className="space-y-3">
                  {activityEntries.map((entry, index) => {
                    const badge = getActivityLabel(entry.action);
                    return (
                      <div
                        key={`activity_${index}`}
                        className="flex items-start justify-between gap-3 rounded-2xl border px-3.5 py-2.5"
                        style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                      >
                        <div className="flex items-start gap-2.5 min-w-0">
                          <Avatar
                            src={entry.actor?.profilePicture}
                            name={entry.actor?.name || "System"}
                            className="w-7 h-7 rounded-full object-cover shrink-0 mt-0.5"
                            fallbackClassName="w-7 h-7 rounded-full bg-primary/10 text-primary text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5"
                          />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                                {entry.actor?.name || "Team Member"}
                              </span>
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}>
                                {badge.label}
                              </span>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-5">
                              {entry.message}
                            </p>
                          </div>
                        </div>

                        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                          {entry.createdAt ? moment(entry.createdAt).fromNow() : ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </div>

      {/* Flag Blocker Modal */}
      <Modal
        isOpen={isBlockerModalOpen}
        onClose={() => !isSubmittingBlocker && setIsBlockerModalOpen(false)}
        title="Flag Task as Blocked"
      >
        <form onSubmit={handleFlagBlocker} className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-5">
            Let your team know why progress is paused so the task surfaces on the Execution Risk Radar until unblocked.
          </p>

          <div className="flex flex-wrap gap-1.5">
            {BLOCKER_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => setBlockerReasonInput(preset)}
                className="rounded-full border px-2.5 py-1 text-[11px] font-medium text-slate-700 dark:text-slate-300 hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                {preset}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Blocker Reason
            </label>
            <textarea
              rows={3}
              required
              maxLength={500}
              placeholder="Describe what you're waiting on..."
              className="form-input !mt-0"
              value={blockerReasonInput}
              onChange={(e) => setBlockerReasonInput(e.target.value)}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              className="btn-secondary w-auto px-5"
              onClick={() => setIsBlockerModalOpen(false)}
              disabled={isSubmittingBlocker}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmittingBlocker}
              className="rounded-2xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold px-5 py-2.5 transition-colors cursor-pointer disabled:opacity-60"
            >
              {isSubmittingBlocker ? "Saving..." : "Flag as Blocked"}
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default ViewTaskDetails;

const InfoBox = ({ label, value }) => {
  return (
    <>
      <label className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</label>
      <div className="text-[12px] md:text-[13px] font-medium text-slate-700 dark:text-slate-200 mt-0.5">{value}</div>
    </>
  );
};

const TodoCheckList = ({ text, isChecked, onCheck }) => {
  return (
    <div className="flex items-center gap-3 p-3 rounded-2xl hover:bg-white/60 dark:hover:bg-slate-800/60 transition-colors">
      <input
        type="checkbox"
        checked={isChecked}
        onChange={onCheck}
        className="w-4 h-4 accent-blue-600 border-gray-300 rounded-sm outline-none cursor-pointer"
      />

      <p className={`text-[13px] ${isChecked ? "line-through text-slate-400 dark:text-slate-500" : "text-slate-800 dark:text-slate-200"}`}>
        {text}
      </p>
    </div>
  );
};

const Attachments = ({ link, index, onClick }) => {
  return (
    <div
      className="flex justify-between bg-white/70 dark:bg-slate-850 border px-3 py-3 rounded-2xl mb-3 mt-2 cursor-pointer hover:bg-white/90 dark:hover:bg-slate-800 transition-colors"
      style={{ borderColor: "var(--border-soft)" }}
      onClick={onClick}
    >
      <div className="flex-1 flex items-center gap-3">
        <span className="text-xs text-gray-400 dark:text-slate-500 font-semibold mr-2">
          {index < 9 ? `0${index + 1}` : index + 1}
        </span>

        <p className="text-xs text-slate-900 dark:text-slate-200 truncate pr-2">{link}</p>
      </div>

      <LuSquareArrowOutUpRight className="text-slate-400" />
    </div>
  );
};

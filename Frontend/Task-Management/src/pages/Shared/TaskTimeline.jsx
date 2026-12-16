import React, { useContext, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import moment from "moment";
import toast from "react-hot-toast";
import {
  LuCalendarDays,
  LuCalendarRange,
  LuChevronDown,
  LuChevronLeft,
  LuChevronRight,
  LuClock,
  LuLayers,
  LuPencil,
  LuPlus,
  LuTrash2,
  LuTriangleAlert,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import Avatar from "../../components/Avatar";
import Modal from "../../components/Modal";
import DeleteAlert from "../../components/DeleteAlert";
import LoadingSpinner from "../../components/LoadingSpinner";
import TaskStatusTabs from "../../components/TaskStatusTabs";
import DatePickerInput, { CustomCalendar } from "../../components/Inputs/CustomCalendar";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { UserContext } from "../../context/userContext";
import { getBifurcationStatusClass } from "../../utils/taskHelpers";

const BIFURCATION_STATUSES = ["Planned", "In Progress", "Blocked", "Done"];

const createEmptyForm = (defaultMemberId = "", defaultTaskId = "", defaultDate = "") => {
  const dateStr = defaultDate || moment().format("YYYY-MM-DD");
  return {
    taskId: defaultTaskId,
    memberId: defaultMemberId,
    title: "",
    notes: "",
    startDate: dateStr,
    endDate: dateStr,
    plannedHours: "2",
    status: "Planned",
  };
};

const TaskTimeline = () => {
  const { user } = useContext(UserContext);
  const navigate = useNavigate();
  const isManager = user?.role === "admin" || user?.role === "super_admin";
  const currentUserId = user?._id || user?.id || "";

  const [windowStart, setWindowStart] = useState(() => moment().startOf("isoWeek").format("YYYY-MM-DD"));
  const WINDOW_DAYS = 7;
  const [statusFilter, setStatusFilter] = useState("All");
  const [selectedMemberFilter, setSelectedMemberFilter] = useState("");

  const [bifurcations, setBifurcations] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState(() => createEmptyForm(currentUserId));
  const [submitting, setSubmitting] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isRangeCalendarOpen, setIsRangeCalendarOpen] = useState(false);
  const [rangeCalendarCoords, setRangeCalendarCoords] = useState({ top: 0, left: 0 });
  const rangeTriggerRef = useRef(null);
  const rangePopoverRef = useRef(null);

  const dateColumns = useMemo(() => {
    const start = moment(windowStart, "YYYY-MM-DD");
    return Array.from({ length: WINDOW_DAYS }, (_, idx) => {
      const day = start.clone().add(idx, "days");
      return {
        iso: day.format("YYYY-MM-DD"),
        dayName: day.format("ddd"),
        dayNum: day.format("DD MMM"),
        isToday: day.isSame(moment(), "day"),
        isWeekend: day.isoWeekday() >= 6,
      };
    });
  }, [windowStart]);

  const windowEnd = useMemo(
    () => moment(windowStart, "YYYY-MM-DD").add(WINDOW_DAYS - 1, "days").format("YYYY-MM-DD"),
    [windowStart]
  );

  useEffect(() => {
    if (!isRangeCalendarOpen) return;

    const handleClickOutside = (e) => {
      if (
        rangeTriggerRef.current?.contains(e.target) ||
        rangePopoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setIsRangeCalendarOpen(false);
    };

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsRangeCalendarOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isRangeCalendarOpen]);

  const toggleRangeCalendar = () => {
    if (!isRangeCalendarOpen && rangeTriggerRef.current) {
      const rect = rangeTriggerRef.current.getBoundingClientRect();
      setRangeCalendarCoords({
        top: Math.min(window.innerHeight - 360, rect.bottom + 8),
        left: Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - 304)),
      });
    }
    setIsRangeCalendarOpen((prev) => !prev);
  };

  const refreshTimelineData = async () => {
    const params = {
      startDate: moment(windowStart, "YYYY-MM-DD").startOf("day").toISOString(),
      endDate: moment(windowEnd, "YYYY-MM-DD").endOf("day").toISOString(),
    };
    if (isManager && selectedMemberFilter) {
      params.memberId = selectedMemberFilter;
    }

    const response = await axiosInstance.get(API_PATHS.TIMELINE.GET_TIMELINE, { params });
    const data = response.data?.data || {};
    setBifurcations(data.bifurcations || []);
    setTasks(data.tasks || []);
    setMembers(data.members || []);
  };

  useEffect(() => {
    let isMounted = true;

    const params = {
      startDate: moment(windowStart, "YYYY-MM-DD").startOf("day").toISOString(),
      endDate: moment(windowEnd, "YYYY-MM-DD").endOf("day").toISOString(),
    };
    if (isManager && selectedMemberFilter) {
      params.memberId = selectedMemberFilter;
    }

    axiosInstance
      .get(API_PATHS.TIMELINE.GET_TIMELINE, { params })
      .then((response) => {
        if (!isMounted) return;
        const data = response.data?.data || {};
        setBifurcations(data.bifurcations || []);
        setTasks(data.tasks || []);
        setMembers(data.members || []);
      })
      .catch((error) => {
        if (!isMounted) return;
        toast.error(error.response?.data?.message || "Failed to load timeline.");
      })
      .finally(() => {
        if (isMounted) {
          setLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [windowStart, windowEnd, isManager, selectedMemberFilter]);

  const statusTabs = useMemo(() => {
    const counts = bifurcations.reduce((acc, item) => {
      acc[item.status] = (acc[item.status] || 0) + 1;
      return acc;
    }, {});

    return [
      { label: "All", count: bifurcations.length },
      { label: "Planned", count: counts.Planned || 0 },
      { label: "In Progress", count: counts["In Progress"] || 0 },
      { label: "Blocked", count: counts.Blocked || 0 },
      { label: "Done", count: counts.Done || 0 },
    ];
  }, [bifurcations]);

  const visibleBifurcations = useMemo(() => {
    if (statusFilter === "All") return bifurcations;
    return bifurcations.filter((item) => item.status === statusFilter);
  }, [bifurcations, statusFilter]);

  const visibleMembers = useMemo(() => {
    if (!isManager) {
      return members.length > 0 ? members : user ? [user] : [];
    }
    if (selectedMemberFilter) {
      return members.filter((m) => m._id === selectedMemberFilter);
    }
    return members;
  }, [isManager, members, selectedMemberFilter, user]);

  // Build per-member swimlanes + daily collision diagnostics
  const memberSwimlanes = useMemo(() => {
    return visibleMembers.map((member) => {
      const memberId = member._id || member.id;
      const memberItems = visibleBifurcations.filter(
        (b) => (b.member?._id || b.member) === memberId
      );

      let totalPlannedHours = 0;
      const dayMap = {};

      dateColumns.forEach((col) => {
        dayMap[col.iso] = { items: [], hours: 0, hasCollision: false };
      });

      memberItems.forEach((item) => {
        const start = moment(item.startDate).startOf("day");
        const end = moment(item.endDate).startOf("day");
        const spanDays = Math.max(1, end.diff(start, "days") + 1);
        const dailyHours = Math.round(((item.plannedHours || 0) / spanDays) * 10) / 10;

        totalPlannedHours += item.plannedHours || 0;

        dateColumns.forEach((col) => {
          const current = moment(col.iso, "YYYY-MM-DD");
          if (current.isBetween(start, end, "day", "[]")) {
            dayMap[col.iso].items.push(item);
            if (item.status !== "Done") {
              dayMap[col.iso].hours += dailyHours;
            }
          }
        });
      });

      let collisionDays = 0;
      dateColumns.forEach((col) => {
        const activeItems = dayMap[col.iso].items.filter((i) => i.status !== "Done");
        if (activeItems.length >= 2 || dayMap[col.iso].hours > 8) {
          dayMap[col.iso].hasCollision = true;
          collisionDays += 1;
        }
      });

      return {
        member,
        memberId,
        items: memberItems,
        dayMap,
        totalPlannedHours: Math.round(totalPlannedHours * 10) / 10,
        collisionDays,
      };
    });
  }, [visibleMembers, visibleBifurcations, dateColumns]);

  // Unscheduled open tasks (tasks in current scope that have 0 bifurcations in this window)
  const unscheduledTasks = useMemo(() => {
    const scheduledTaskIds = new Set(
      bifurcations.map((b) => (b.task?._id || b.task)?.toString())
    );
    return tasks
      .filter((t) => t.status !== "Completed" && !scheduledTaskIds.has(t._id?.toString()))
      .slice(0, 6);
  }, [tasks, bifurcations]);

  const openCreateModal = (preset = {}) => {
    const defaultMember = isManager
      ? preset.memberId || selectedMemberFilter || members[0]?._id || currentUserId
      : currentUserId;
    const defaultTask = preset.taskId || tasks[0]?._id || "";
    setEditingItem(null);
    setFormData(createEmptyForm(defaultMember, defaultTask, preset.date || moment().format("YYYY-MM-DD")));
    setIsModalOpen(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setFormData({
      taskId: item.task?._id || item.task || "",
      memberId: item.member?._id || item.member || currentUserId,
      title: item.title || "",
      notes: item.notes || "",
      startDate: moment(item.startDate).format("YYYY-MM-DD"),
      endDate: moment(item.endDate).format("YYYY-MM-DD"),
      plannedHours: String(item.plannedHours ?? 2),
      status: item.status || "Planned",
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.taskId) {
      toast.error("Please select a task.");
      return;
    }
    if (formData.title.trim().length < 2) {
      toast.error("Please enter a bifurcation title (at least 2 characters).");
      return;
    }
    if (moment(formData.endDate).isBefore(moment(formData.startDate), "day")) {
      toast.error("End date cannot be before start date.");
      return;
    }

    const payload = {
      taskId: formData.taskId,
      title: formData.title.trim(),
      notes: formData.notes.trim(),
      startDate: moment(formData.startDate, "YYYY-MM-DD").startOf("day").toISOString(),
      endDate: moment(formData.endDate, "YYYY-MM-DD").startOf("day").toISOString(),
      plannedHours: Number(formData.plannedHours) || 2,
      status: formData.status,
    };

    if (isManager && formData.memberId) {
      payload.memberId = formData.memberId;
    }

    setSubmitting(true);
    try {
      if (editingItem) {
        await axiosInstance.put(API_PATHS.TIMELINE.UPDATE_BIFURCATION(editingItem._id), payload);
        toast.success("Timeline bifurcation updated.");
      } else {
        await axiosInstance.post(API_PATHS.TIMELINE.CREATE_BIFURCATION, payload);
        toast.success("Timeline bifurcation added.");
      }
      setIsModalOpen(false);
      setEditingItem(null);
      await refreshTimelineData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to save bifurcation.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await axiosInstance.delete(API_PATHS.TIMELINE.DELETE_BIFURCATION(deleteTarget._id));
      toast.success("Timeline bifurcation deleted.");
      setDeleteTarget(null);
      await refreshTimelineData();
    } catch (error) {
      toast.error(error.response?.data?.message || "Failed to delete bifurcation.");
    }
  };

  const shiftWindow = (direction) => {
    setWindowStart((prev) =>
      moment(prev, "YYYY-MM-DD")
        .add(direction * WINDOW_DAYS, "days")
        .format("YYYY-MM-DD")
    );
  };

  const availableTasksForForm = useMemo(() => {
    if (!isManager || !formData.memberId) return tasks;
    const assignedToMember = tasks.filter((t) =>
      t.assignedTo?.some((u) => (u._id || u) === formData.memberId)
    );
    return assignedToMember.length > 0 ? assignedToMember : tasks;
  }, [isManager, formData.memberId, tasks]);

  return (
    <DashboardLayout activeMenu="Timeline">
      <div className="my-5 space-y-5 animate-slide-down">
        {/* Header */}
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <p className="soft-label">
              {isManager ? "Team Schedule & Capacity" : "Personal Schedule"}
            </p>
            <h2 className="page-title mt-1.5">Task Timeline Bifurcation</h2>
            <p className="page-subtitle mt-1">
              {isManager
                ? "Inspect and manage member-by-member task slices, planned hours, and deadline collisions."
                : "Break down your assigned tasks across specific dates and track your daily execution plan."}
            </p>
          </div>

          <button
            type="button"
            onClick={() => openCreateModal()}
            disabled={tasks.length === 0}
            className="btn-primary !w-auto shrink-0 inline-flex items-center justify-center gap-2 px-5 py-2.5 disabled:opacity-50"
          >
            <LuPlus className="text-base" />
            Add Bifurcation
          </button>
        </div>

        {/* Single-Row Controls Bar */}
        <div className="card p-3.5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => shiftWindow(-1)}
              className="w-8 h-8 rounded-full border flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary cursor-pointer shrink-0"
              style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              aria-label="Previous week"
            >
              <LuChevronLeft className="text-sm" />
            </button>

            <button
              ref={rangeTriggerRef}
              type="button"
              onClick={toggleRangeCalendar}
              className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-xs font-semibold tabular-nums cursor-pointer transition-colors whitespace-nowrap ${isRangeCalendarOpen
                  ? "border-primary text-primary"
                  : "text-slate-800 dark:text-slate-100 hover:border-primary/40"
                }`}
              style={{ background: "var(--surface-2)", borderColor: isRangeCalendarOpen ? "var(--primary)" : "var(--border-soft)" }}
              title="Jump to week in calendar"
            >
              <LuCalendarDays className="text-sm text-primary shrink-0" />
              <span>
                {moment(windowStart).format("DD MMM")} – {moment(windowEnd).format("DD MMM YYYY")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => shiftWindow(1)}
              className="w-8 h-8 rounded-full border flex items-center justify-center text-slate-600 dark:text-slate-300 hover:text-primary cursor-pointer shrink-0"
              style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              aria-label="Next week"
            >
              <LuChevronRight className="text-sm" />
            </button>

            {isRangeCalendarOpen &&
              createPortal(
                <div
                  ref={rangePopoverRef}
                  className="fixed z-[220]"
                  style={{ top: rangeCalendarCoords.top, left: rangeCalendarCoords.left }}
                >
                  <CustomCalendar
                    value={windowStart}
                    onChange={(iso) => {
                      setWindowStart(moment(iso, "YYYY-MM-DD").startOf("isoWeek").format("YYYY-MM-DD"));
                    }}
                    onClose={() => setIsRangeCalendarOpen(false)}
                  />
                </div>,
                document.body
              )}
          </div>

          <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5 lg:justify-end min-w-0">
            {isManager && members.length > 0 && (
              <div className="relative shrink-0">
                <select
                  value={selectedMemberFilter}
                  onChange={(e) => setSelectedMemberFilter(e.target.value)}
                  className="appearance-none rounded-full border pl-4 pr-9 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 outline-none cursor-pointer"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                >
                  <option value="" className="bg-white dark:bg-slate-900">All Members ({members.length})</option>
                  {members.map((m) => (
                    <option key={m._id} value={m._id} className="bg-white dark:bg-slate-900">{m.name}</option>
                  ))}
                </select>
                <LuChevronDown className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-400" />
              </div>
            )}

            <TaskStatusTabs
              tabs={statusTabs}
              activeTab={statusFilter}
              setActiveTab={setStatusFilter}
            />
          </div>
        </div>

        {/* Unscheduled Tasks Quick-Bifurcate Strip */}
        {!loading && unscheduledTasks.length > 0 && (
          <div className="card p-4">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <LuLayers className="text-primary text-base" />
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Unscheduled Open Tasks
                </h3>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Quick-split into timeline blocks
                </span>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {unscheduledTasks.map((t) => (
                <button
                  key={t._id}
                  type="button"
                  onClick={() =>
                    openCreateModal({
                      taskId: t._id,
                      memberId: isManager ? (t.assignedTo?.[0]?._id || currentUserId) : currentUserId,
                      date: moment().format("YYYY-MM-DD"),
                    })
                  }
                  className="inline-flex items-center gap-2 rounded-2xl border px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                >
                  <LuPlus className="text-xs text-primary shrink-0" />
                  <span className="truncate max-w-[180px] font-semibold">{t.title}</span>
                  <span className="text-[11px] text-slate-400 tabular-nums">
                    Due {moment(t.dueDate).format("DD MMM")}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Swimlane Content */}
        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : memberSwimlanes.length === 0 ? (
          <div className="card py-16 text-center">
            <LuCalendarRange className="mx-auto text-3xl text-primary mb-3" />
            <h3 className="text-base font-semibold text-slate-800 dark:text-slate-100">
              No members available for timeline
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              Assign tasks and add bifurcations to see your team schedule here.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Swimlane Matrix */}
            <div className="hidden lg:block table-shell overflow-x-auto">
              <div className="min-w-[980px]">
                {/* Header Row */}
                <div
                  className="grid border-b soft-divider"
                  style={{
                    gridTemplateColumns: `230px repeat(${dateColumns.length}, minmax(115px, 1fr))`,
                  }}
                >
                  <div className="p-3.5 text-xs font-semibold uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">
                    Member
                  </div>
                  {dateColumns.map((col) => (
                    <div
                      key={col.iso}
                      className={`p-3 text-center border-l soft-divider ${col.isToday
                          ? "bg-primary/10 text-primary"
                          : col.isWeekend
                            ? "bg-slate-100/40 dark:bg-slate-900/40"
                            : ""
                        }`}
                    >
                      <p className="text-[10px] uppercase tracking-wider font-semibold text-slate-400">
                        {col.dayName}
                      </p>
                      <p className={`text-xs font-semibold mt-0.5 tabular-nums ${col.isToday ? "text-primary" : "text-slate-700 dark:text-slate-200"}`}>
                        {col.dayNum}
                      </p>
                    </div>
                  ))}
                </div>

                {/* Member Rows */}
                {memberSwimlanes.map(({ member, memberId, dayMap, totalPlannedHours, collisionDays }) => (
                  <div
                    key={memberId}
                    className="grid border-b last:border-b-0 soft-divider"
                    style={{
                      gridTemplateColumns: `230px repeat(${dateColumns.length}, minmax(115px, 1fr))`,
                    }}
                  >
                    {/* Member Cell */}
                    <div className="p-3.5 flex flex-col justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Avatar
                          src={member.profilePicture}
                          name={member.name}
                          className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200/70 dark:border-slate-700"
                          fallbackClassName="w-9 h-9 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {member.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            {totalPlannedHours}h planned
                          </p>
                        </div>
                      </div>

                      {collisionDays > 0 && (
                        <span className="inline-flex w-fit items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70 tabular-nums">
                          <LuTriangleAlert className="text-[11px]" />
                          {collisionDays} busy {collisionDays === 1 ? "day" : "days"}
                        </span>
                      )}
                    </div>

                    {/* Day Cells */}
                    {dateColumns.map((col) => {
                      const cell = dayMap[col.iso];
                      return (
                        <div
                          key={`${memberId}_${col.iso}`}
                          className={`group/cell p-2 border-l soft-divider min-h-[104px] flex flex-col gap-1.5 transition-colors ${cell.hasCollision
                              ? "bg-amber-50/50 dark:bg-amber-950/20"
                              : col.isToday
                                ? "bg-primary/[0.04]"
                                : ""
                            }`}
                        >
                          {cell.items.map((item) => (
                            <div
                              key={`${item._id}_${col.iso}`}
                              className={`rounded-xl p-2 text-[11px] transition-all ${getBifurcationStatusClass(item.status)}`}
                            >
                              <div className="flex items-start justify-between gap-1">
                                <p className="font-semibold line-clamp-2 leading-4">
                                  {item.title}
                                </p>
                                <div className="flex items-center gap-0.5 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => openEditModal(item)}
                                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                    title="Edit bifurcation"
                                  >
                                    <LuPencil className="text-[10px]" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setDeleteTarget(item)}
                                    className="p-0.5 rounded hover:bg-black/10 dark:hover:bg-white/10 cursor-pointer"
                                    title="Delete bifurcation"
                                  >
                                    <LuTrash2 className="text-[10px]" />
                                  </button>
                                </div>
                              </div>

                              {item.task?.title && (
                                <button
                                  type="button"
                                  onClick={() => navigate(`/user/task-details/${item.task._id}`)}
                                  className="mt-1 block text-left text-[10px] opacity-80 hover:underline truncate max-w-full cursor-pointer"
                                  title={`Open task: ${item.task.title}`}
                                >
                                  {item.task.title}
                                </button>
                              )}

                              <div className="mt-1 flex items-center justify-between text-[10px] opacity-80 tabular-nums">
                                <span>{item.plannedHours}h</span>
                                <span>{item.status}</span>
                              </div>
                            </div>
                          ))}

                          <button
                            type="button"
                            onClick={() => openCreateModal({ memberId, date: col.iso })}
                            className="mt-auto opacity-0 group-hover/cell:opacity-100 focus:opacity-100 inline-flex items-center justify-center gap-1 rounded-lg border border-dashed border-slate-300 dark:border-slate-700 py-1 text-[10px] font-medium text-slate-500 dark:text-slate-400 hover:border-primary hover:text-primary transition-all cursor-pointer"
                          >
                            <LuPlus className="text-[10px]" /> Add
                          </button>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>

            {/* Mobile / Tablet Agenda View */}
            <div className="grid grid-cols-1 gap-4 lg:hidden">
              {memberSwimlanes.map(({ member, memberId, items, totalPlannedHours, collisionDays }) => (
                <div key={memberId} className="card p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar
                        src={member.profilePicture}
                        name={member.name}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                        fallbackClassName="w-10 h-10 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {member.name}
                        </p>
                        <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {totalPlannedHours}h planned · {items.length} {items.length === 1 ? "block" : "blocks"}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openCreateModal({ memberId })}
                      className="rounded-full border px-3 py-1.5 text-xs font-semibold text-primary cursor-pointer"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                    >
                      + Add
                    </button>
                  </div>

                  {collisionDays > 0 && (
                    <div className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800/70">
                      <LuTriangleAlert className="text-xs" />
                      {collisionDays} high-load {collisionDays === 1 ? "day" : "days"} in this window
                    </div>
                  )}

                  {items.length === 0 ? (
                    <p className="text-xs text-slate-400 py-2">
                      No bifurcations scheduled in this date window.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {items.map((item) => (
                        <div
                          key={item._id}
                          className="rounded-2xl border p-3 flex items-start justify-between gap-3"
                          style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                        >
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${getBifurcationStatusClass(item.status)}`}>
                                {item.status}
                              </span>
                              <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                                {moment(item.startDate).format("DD MMM")}
                                {!moment(item.startDate).isSame(item.endDate, "day") && ` – ${moment(item.endDate).format("DD MMM")}`}
                                {" · "}
                                {item.plannedHours}h
                              </span>
                            </div>

                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 mt-1">
                              {item.title}
                            </p>
                            {item.task?.title && (
                              <button
                                type="button"
                                onClick={() => navigate(`/user/task-details/${item.task._id}`)}
                                className="text-xs text-primary hover:underline mt-0.5 text-left cursor-pointer"
                              >
                                {item.task.title}
                              </button>
                            )}
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => openEditModal(item)}
                              className="p-1.5 rounded-full hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-500 dark:text-slate-300 cursor-pointer"
                            >
                              <LuPencil className="text-xs" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(item)}
                              className="p-1.5 rounded-full hover:bg-rose-100 dark:hover:bg-rose-950/60 text-rose-500 cursor-pointer"
                            >
                              <LuTrash2 className="text-xs" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>

      {/* Create / Edit Bifurcation Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => !submitting && setIsModalOpen(false)}
        title={editingItem ? "Update Timeline Bifurcation" : "Add Timeline Bifurcation"}
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          {isManager && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Member
              </label>
              <select
                value={formData.memberId}
                onChange={(e) => setFormData((prev) => ({ ...prev, memberId: e.target.value }))}
                className="form-input !mt-0"
                required
              >
                {members.map((m) => (
                  <option key={m._id} value={m._id}>{m.name} ({m.role})</option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Parent Task
            </label>
            <select
              value={formData.taskId}
              onChange={(e) => setFormData((prev) => ({ ...prev, taskId: e.target.value }))}
              className="form-input !mt-0"
              required
            >
              <option value="">Select a task...</option>
              {availableTasksForForm.map((t) => (
                <option key={t._id} value={t._id}>
                  {t.title} (Due {moment(t.dueDate).format("DD MMM")})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Bifurcation / Work Slice Title
            </label>
            <input
              type="text"
              required
              maxLength={160}
              placeholder="e.g. Implement API validation & tests"
              value={formData.title}
              onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
              className="form-input !mt-0"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Start Date
              </label>
              <DatePickerInput
                value={formData.startDate}
                onChange={(iso) =>
                  setFormData((prev) => ({
                    ...prev,
                    startDate: iso,
                    endDate: moment(prev.endDate).isBefore(moment(iso), "day") ? iso : prev.endDate,
                  }))
                }
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                End Date
              </label>
              <DatePickerInput
                value={formData.endDate}
                minDate={formData.startDate}
                onChange={(iso) => setFormData((prev) => ({ ...prev, endDate: iso }))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Planned Hours
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="0.5"
                  max="100"
                  step="0.5"
                  required
                  value={formData.plannedHours}
                  onChange={(e) => setFormData((prev) => ({ ...prev, plannedHours: e.target.value }))}
                  className="form-input !mt-0 pr-9 tabular-nums"
                />
                <LuClock className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-sm pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData((prev) => ({ ...prev, status: e.target.value }))}
                className="form-input !mt-0"
              >
                {BIFURCATION_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Notes <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={2}
              maxLength={500}
              placeholder="Optional context or handoff notes..."
              value={formData.notes}
              onChange={(e) => setFormData((prev) => ({ ...prev, notes: e.target.value }))}
              className="form-input !mt-0"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-2">
            <button
              type="button"
              className="btn-secondary w-auto px-5"
              onClick={() => setIsModalOpen(false)}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary w-auto px-6 disabled:opacity-60"
            >
              {submitting ? "Saving..." : editingItem ? "Update" : "Add Bifurcation"}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete Timeline Bifurcation"
      >
        <DeleteAlert
          content={`Remove "${deleteTarget?.title || "this bifurcation"}" from the timeline?`}
          onDelete={handleDelete}
        />
      </Modal>
    </DashboardLayout>
  );
};

export default TaskTimeline;

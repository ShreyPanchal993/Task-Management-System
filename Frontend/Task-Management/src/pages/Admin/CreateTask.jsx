import React, { useContext, useEffect, useRef, useState } from 'react'
import DashboardLayout from '../../components/layouts/DashboardLayout'
import { UserContext } from '../../context/userContext'
import { PRIORITY_DATA } from '../../utils/data.js'
import axiosInstance from '../../utils/axiosInstance.js'
import { API_PATHS } from '../../utils/apiPaths.js'
import toast from 'react-hot-toast'
import { useNavigate, useLocation } from 'react-router-dom'
import moment from 'moment'
import { LuArrowLeft, LuTriangleAlert, LuClock, LuEye, LuTrash2 } from 'react-icons/lu';
import SelectDropDown from '../../components/Inputs/SelectDropdown'
import SelectUsers from '../../components/Inputs/SelectUsers'
import DatePickerInput from '../../components/Inputs/CustomCalendar'
import TodoListInput from '../../components/Inputs/TodoListInput'
import AddAttachmentsInputs from '../../components/Inputs/AddAttachmentsInputs'
import Modal from '../../components/Modal'
import DeleteAlert from '../../components/DeleteAlert'
import { useUserAuth } from '../../hooks/useUserAuth'

const DATE_FORMAT = "DD/MM/YYYY";

const EMPTY_FORM = (defaultProjectId = "") => ({
  title: "",
  description: "",
  priority: PRIORITY_DATA[0].value,
  project: defaultProjectId,
  startDate: moment().format(DATE_FORMAT),
  dueDate: moment().format(DATE_FORMAT),
  estimatedHours: "",
  assignedTo: [],
  todoChecklist: [],
  attachments: [],
});

const formatDueDateForInput = (value = "") => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
};

const parseDueDateToIsoString = (value) => {
  const parsedDate = moment(value, DATE_FORMAT, true);
  if (!parsedDate.isValid()) return null;
  return parsedDate.startOf("day").toISOString();
};

const parseEstimatedHours = (value) => {
  if (value === "" || value === null || typeof value === "undefined") {
    return null;
  }
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
};

const CreateTask = () => {
  useUserAuth();
  const { user: currentUser } = useContext(UserContext);
  const isMember = currentUser?.role === "member";
  const projectsBasePath = isMember ? "/user/projects" : "/admin/projects";

  const location = useLocation();
  const { taskId, projectId: initialProjectId = "" } = location.state || {};
  const navigate = useNavigate();

  const [taskData, setTaskData] = useState(() => EMPTY_FORM(initialProjectId));
  const [projects, setProjects] = useState([]);
  const [currentTask, setCurrentTask] = useState(null);
  const [usersMeta, setUsersMeta] = useState([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [openDeleteAlert, setOpenDeleteAlert] = useState(false);
  const [openLeaveAlert, setOpenLeaveAlert] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const pendingNavRef = useRef(null);

  useEffect(() => {
    const handleBeforeUnload = (e) => {
      if (isDirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty]);

  const safeNavigate = (path, options) => {
    if (isDirty) {
      pendingNavRef.current = { path, options };
      setOpenLeaveAlert(true);
    } else {
      navigate(path, options);
    }
  };

  const confirmLeave = () => {
    setOpenLeaveAlert(false);
    setIsDirty(false);
    if (pendingNavRef.current) {
      navigate(pendingNavRef.current.path, pendingNavRef.current.options);
      pendingNavRef.current = null;
    }
  };

  const cancelLeave = () => {
    setOpenLeaveAlert(false);
    pendingNavRef.current = null;
  };

  const handleValueChange = (key, value) => {
    setTaskData((prev) => ({ ...prev, [key]: value }));
    setIsDirty(true);
  };

  const clearData = () => {
    setTaskData(EMPTY_FORM(initialProjectId));
    setIsDirty(false);
  };

  const createTask = async () => {
    setLoading(true);
    try {
      const todoList = taskData.todoChecklist?.map((item) => ({
        text: item,
        completed: false,
      }));

      await axiosInstance.post(API_PATHS.TASKS.CREATE_TASK, {
        ...taskData,
        estimatedHours: parseEstimatedHours(taskData.estimatedHours),
        startDate: parseDueDateToIsoString(taskData.startDate),
        dueDate: parseDueDateToIsoString(taskData.dueDate),
        todoChecklist: todoList,
      });

      setIsDirty(false);
      toast.success("Task created successfully!");
      const targetProjectId = taskData.project || initialProjectId;
      if (targetProjectId) {
        navigate(`${projectsBasePath}/${targetProjectId}`);
      } else {
        clearData();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create task.");
    } finally {
      setLoading(false);
    }
  };

  const updateTask = async () => {
    setLoading(true);
    try {
      const todoList = taskData.todoChecklist?.map((item) => {
        const prevTodoChecklist = currentTask?.todoChecklist || [];
        const matchedTask = prevTodoChecklist.find((t) => t.text === item);
        return { text: item, completed: matchedTask ? matchedTask.completed : false };
      });

      await axiosInstance.put(API_PATHS.TASKS.UPDATE_TASK(taskId), {
        ...taskData,
        estimatedHours: parseEstimatedHours(taskData.estimatedHours),
        startDate: parseDueDateToIsoString(taskData.startDate),
        dueDate: parseDueDateToIsoString(taskData.dueDate),
        todoChecklist: todoList,
      });

      setIsDirty(false);
      toast.success("Task updated successfully!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update task.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async () => {
    setError(null);

    if (!taskData.project) { setError("Please select a project"); return; }
    if (!taskData.title.trim()) { setError("Title is required"); return; }
    if (!taskData.description.trim()) { setError("Description is required"); return; }
    if (!taskData.startDate) { setError("Start date is required"); return; }
    if (!moment(taskData.startDate, DATE_FORMAT, true).isValid()) {
      setError("Start date must be in DD/MM/YYYY format"); return;
    }
    if (!taskData.dueDate) { setError("Due date is required"); return; }
    if (!moment(taskData.dueDate, DATE_FORMAT, true).isValid()) {
      setError("Due date must be in DD/MM/YYYY format"); return;
    }
    if (moment(taskData.dueDate, DATE_FORMAT, true).isBefore(moment(taskData.startDate, DATE_FORMAT, true), "day")) {
      setError("Due date must be on or after start date"); return;
    }
    if (taskData.estimatedHours !== "") {
      const hours = Number(taskData.estimatedHours);
      if (!Number.isFinite(hours) || hours < 0.5 || hours > 500) {
        setError("Estimated hours must be between 0.5 and 500");
        return;
      }
    }
    if (taskData.assignedTo?.length === 0) { setError("Task not assigned to any member"); return; }
    if (taskData.todoChecklist?.length === 0) { setError("Add at least one todo task"); return; }

    if (taskId) { updateTask(); return; }
    createTask();
  };

  const deleteTask = async () => {
    try {
      await axiosInstance.delete(API_PATHS.TASKS.DELETE_TASK(taskId));
      setOpenDeleteAlert(false);
      setIsDirty(false);
      toast.success("Task deleted successfully");
      const targetProjectId = taskData.project || initialProjectId;
      navigate(targetProjectId ? `${projectsBasePath}/${targetProjectId}` : projectsBasePath);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete task.");
    }
  };

  useEffect(() => {
    if (!taskId) return undefined;

    let active = true;
    axiosInstance
      .get(API_PATHS.TASKS.GET_TASK_BY_ID(taskId))
      .then((response) => {
        if (!active || !response.data?.data) return;
        const taskInfo = response.data.data;
        setCurrentTask(taskInfo);
        setTaskData({
          title: taskInfo.title,
          description: taskInfo.description,
          priority: taskInfo.priority,
          project: taskInfo.project?._id || taskInfo.project || "",
          startDate: (taskInfo.startDate || taskInfo.createdAt)
            ? moment(taskInfo.startDate || taskInfo.createdAt).format(DATE_FORMAT)
            : moment().format(DATE_FORMAT),
          dueDate: taskInfo.dueDate
            ? moment(taskInfo.dueDate).format(DATE_FORMAT)
            : moment().format(DATE_FORMAT),
          estimatedHours:
            typeof taskInfo.estimatedHours === "number" ? String(taskInfo.estimatedHours) : "",
          assignedTo: taskInfo?.assignedTo?.map((item) => item._id) || [],
          todoChecklist: taskInfo?.todoChecklist?.map((item) => item.text) || [],
          attachments: taskInfo?.attachments || [],
        });
        setIsDirty(false);
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || "Failed to load task details.");
        }
      });

    return () => {
      active = false;
    };
  }, [taskId]);

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(API_PATHS.PROJECTS.GET_ALL)
      .then((res) => {
        if (active) {
          setProjects(res.data?.data || []);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const selectedProject = projects.find((p) => p._id === taskData.project);
  const projectAllowedUsers = selectedProject
    ? isMember
      ? selectedProject.members || []
      : [
          ...(selectedProject.members || []),
          ...(selectedProject.admins || []).filter(
            (a) => !(selectedProject.members || []).some((m) => m._id === a._id)
          ),
        ]
    : null;

  const overloadedAssignees = usersMeta.filter(
    (u) => taskData.assignedTo.includes(u._id) && u.workloadLevel === "Heavy"
  );

  return (
    <DashboardLayout activeMenu={isMember ? "My Projects" : "Projects"}>
      <div className="mt-5 mb-10 animate-slide-down">
        <div className="flex justify-center">
          <div className="form-card w-full max-w-4xl">

            <div className="mb-4">
              <button
                type="button"
                onClick={() => {
                  const backProjectId = taskData.project || initialProjectId;
                  navigate(backProjectId ? `${projectsBasePath}/${backProjectId}` : projectsBasePath);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-medium text-slate-600 dark:text-slate-300 hover:border-primary/40 transition cursor-pointer"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                <LuArrowLeft className="w-3.5 h-3.5" />
                <span>{taskData.project || initialProjectId ? "Back to Project" : "Back to Projects"}</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="soft-label">{taskId ? "Task Editor" : "New Task"}</p>
                <h2 className="text-xl md:text-2xl font-semibold mt-2">
                  {taskId ? "Update Task" : "Create Task"}
                </h2>
              </div>

              {taskId && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-slate-700 dark:text-slate-200 rounded-full px-4 py-2 border transition-colors cursor-pointer hover:border-primary/40 hover:text-primary"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                    onClick={() => safeNavigate(`/user/task-details/${taskId}`)}
                  >
                    <LuEye className="text-base" /> Details & Activity
                  </button>

                  <button
                    type="button"
                    className="flex items-center gap-1.5 text-[13px] font-medium text-rose-700 dark:text-rose-300 bg-rose-100/70 dark:bg-rose-950/40 rounded-full px-4 py-2 border border-rose-200 dark:border-rose-800 hover:border-rose-300 dark:hover:border-rose-700 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors cursor-pointer"
                    onClick={() => setOpenDeleteAlert(true)}
                  >
                    <LuTrash2 className="text-base" /> Delete
                  </button>
                </div>
              )}
            </div>

            <div className="mt-6">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">
                Project
              </label>
              <SelectDropDown
                options={projects.map((p) => ({ value: p._id, label: p.name }))}
                value={taskData.project}
                onChange={(nextProjectId) => {
                  const targetProj = projects.find((p) => p._id === nextProjectId);
                  const allowedSet = new Set([
                    ...(targetProj?.members || []).map((m) => m._id),
                    ...(targetProj?.admins || []).map((a) => a._id),
                  ]);
                  setTaskData((prev) => ({
                    ...prev,
                    project: nextProjectId,
                    assignedTo: prev.assignedTo.filter((id) => allowedSet.has(id)),
                  }));
                  setIsDirty(true);
                }}
                placeholder={projects.length === 0 ? "Create a project first..." : "Select Project"}
              />
            </div>

            <div className="mt-4">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Task Title</label>
              <input
                placeholder="Create App UI"
                className="form-input mt-1.5"
                value={taskData.title}
                onChange={({ target }) => handleValueChange("title", target.value)}
              />
            </div>

            <div className="mt-5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Description</label>
              <textarea
                placeholder="Describe Task"
                className="form-input mt-1.5"
                rows={5}
                value={taskData.description}
                onChange={({ target }) => handleValueChange("description", target.value)}
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-5">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Priority</label>
                <SelectDropDown
                  options={PRIORITY_DATA}
                  value={taskData.priority}
                  onChange={(value) => handleValueChange("priority", value)}
                  placeholder="Select Priority"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Start Date</label>
                <div className="mt-2">
                  <DatePickerInput
                    editable
                    placeholder="DD/MM/YYYY"
                    displayValue={taskData.startDate}
                    value={
                      moment(taskData.startDate, DATE_FORMAT, true).isValid()
                        ? moment(taskData.startDate, DATE_FORMAT, true).format("YYYY-MM-DD")
                        : ""
                    }
                    onTextChange={(val) =>
                      handleValueChange("startDate", formatDueDateForInput(val))
                    }
                    onChange={(iso) =>
                      handleValueChange(
                        "startDate",
                        iso ? moment(iso, "YYYY-MM-DD").format(DATE_FORMAT) : ""
                      )
                    }
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Due Date</label>
                <div className="mt-2">
                  <DatePickerInput
                    editable
                    placeholder="DD/MM/YYYY"
                    displayValue={taskData.dueDate}
                    minDate={
                      moment(taskData.startDate, DATE_FORMAT, true).isValid()
                        ? moment(taskData.startDate, DATE_FORMAT, true).format("YYYY-MM-DD")
                        : ""
                    }
                    value={
                      moment(taskData.dueDate, DATE_FORMAT, true).isValid()
                        ? moment(taskData.dueDate, DATE_FORMAT, true).format("YYYY-MM-DD")
                        : ""
                    }
                    onTextChange={(val) =>
                      handleValueChange("dueDate", formatDueDateForInput(val))
                    }
                    onChange={(iso) =>
                      handleValueChange(
                        "dueDate",
                        iso ? moment(iso, "YYYY-MM-DD").format(DATE_FORMAT) : ""
                      )
                    }
                  />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Est. Hours <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <div className="relative w-full mt-2">
                  <input
                    placeholder="e.g. 4"
                    className="form-input !mt-0 h-[50px] pr-10 tabular-nums"
                    value={taskData.estimatedHours}
                    onChange={({ target }) => handleValueChange("estimatedHours", target.value)}
                    type="number"
                    min="0.5"
                    max="500"
                    step="0.5"
                  />
                  <LuClock className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none text-base" />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Assign To</label>
                <SelectUsers
                  selectedUsers={taskData.assignedTo}
                  setSelectedUsers={(value) => handleValueChange("assignedTo", value)}
                  onUsersMetaChange={setUsersMeta}
                  allowedUsers={projectAllowedUsers}
                />
              </div>
            </div>

            {overloadedAssignees.length > 0 && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200/90 dark:border-amber-800/70 bg-amber-50/80 dark:bg-amber-950/35 px-4 py-3 text-xs text-amber-800 dark:text-amber-200 animate-fade-in">
                <LuTriangleAlert className="text-base text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div className="leading-5">
                  <span className="font-semibold">Capacity notice:</span>{" "}
                  {overloadedAssignees
                    .map((u) => {
                      const active = u.activeTasks ?? ((u.pendingTasks || 0) + (u.inProgressTasks || 0) + (u.blockedTasks || 0));
                      const details = [`${active} active`];
                      if (u.overdueTasks > 0) details.push(`${u.overdueTasks} overdue`);
                      if (u.activeEstimatedHours > 0) details.push(`${u.activeEstimatedHours}h est.`);
                      return `${u.name} (${details.join(", ")})`;
                    })
                    .join(" · ")}{" "}
                  currently carries a heavy workload. Consider balancing if this deadline is tight.
                </div>
              </div>
            )}

            <div className="mt-5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">TODO Checklist</label>
              <TodoListInput
                todoList={taskData?.todoChecklist}
                setTodoList={(value) => handleValueChange("todoChecklist", value)}
              />
            </div>

            <div className="mt-5">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Add Attachments</label>
              <AddAttachmentsInputs
                attachments={taskData?.attachments}
                setAttachments={(value) => handleValueChange("attachments", value)}
              />
            </div>

            {error && (
              <p className="text-sm font-medium text-red-500 mt-5">{error}</p>
            )}

            <div className="flex justify-end mt-8">
              <button
                className="add-btn px-8 py-3"
                onClick={handleSubmit}
                disabled={loading}
              >
                {loading
                  ? taskId ? "Updating..." : "Creating..."
                  : taskId ? "UPDATE TASK" : "CREATE TASK"
                }
              </button>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={openDeleteAlert}
        onClose={() => setOpenDeleteAlert(false)}
        title="Delete Task"
      >
        <DeleteAlert
          content="Are you sure you want to delete this task?"
          onDelete={() => deleteTask()}
        />
      </Modal>

      <Modal
        isOpen={openLeaveAlert}
        onClose={cancelLeave}
        title="Unsaved Changes"
      >
        <p className="text-sm text-slate-600 dark:text-slate-300">
          You have unsaved changes. Are you sure you want to leave? Your changes will be lost.
        </p>
        <div className="flex justify-end gap-3 mt-6">
          <button
            type="button"
            className="btn-secondary px-5"
            onClick={cancelLeave}
          >
            Stay
          </button>
          <button
            type="button"
            className="flex items-center justify-center gap-1.5 text-sm font-semibold text-rose-700 dark:text-rose-300 bg-rose-100/80 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-full px-5 py-2 cursor-pointer hover:bg-rose-200/80 dark:hover:bg-rose-900/50 transition-colors"
            onClick={confirmLeave}
          >
            Leave anyway
          </button>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default CreateTask;

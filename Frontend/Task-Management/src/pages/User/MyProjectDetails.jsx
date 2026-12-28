import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuClipboardList,
  LuPlus,
  LuSearch,
  LuUsers,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import LoadingSpinner from "../../components/LoadingSpinner";
import Avatar from "../../components/Avatar";
import TaskCard from "../../components/Cards/TaskCard";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";

const MyProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [loading, setLoading] = useState(true);
  const [taskStatusFilter, setTaskStatusFilter] = useState("All");
  const [taskSearch, setTaskSearch] = useState("");

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(API_PATHS.PROJECTS.GET_BY_ID(id))
      .then((res) => {
        if (!active) return;
        const data = res.data?.data || {};
        setProject(data.project || null);
        setTasks(data.tasks || []);
        setKpis(data.kpis || null);
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || "Failed to load project.");
          navigate("/user/projects");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, navigate]);

  return (
    <DashboardLayout activeMenu="My Projects">
      <div className="mt-5 mb-10 space-y-5 animate-slide-down">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/user/projects")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/40 transition cursor-pointer"
            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
          >
            <LuArrowLeft className="w-4 h-4" />
            <span>Back to My Projects</span>
          </button>

          {project && (
            <button
              type="button"
              onClick={() =>
                navigate("/user/create-task", {
                  state: { projectId: project._id, projectName: project.name },
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold shadow-sm hover:bg-primary/90 transition cursor-pointer"
            >
              <LuPlus className="w-4 h-4" />
              <span>Create Task in Project</span>
            </button>
          )}
        </div>

        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : project ? (
          <>
            <div
              className="rounded-3xl border p-5 sm:p-6 space-y-5"
              style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
            >
              <div>
                <p className="soft-label">Project Workspace</p>
                <div className="flex flex-wrap items-center gap-2.5 mt-1">
                  <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">
                    {project.name}
                  </h2>
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-full bg-primary/12 text-primary">
                    {project.status}
                  </span>
                </div>
                {project.description && (
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5 max-w-3xl">
                    {project.description}
                  </p>
                )}
              </div>

              {kpis && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { label: "My Assigned Tasks", val: kpis.totalTasks, color: "text-slate-900 dark:text-white" },
                    { label: "Active", val: kpis.activeTasks, color: "text-primary" },
                    { label: "Completed", val: `${kpis.completedTasks} (${kpis.completionRate}%)`, color: "text-emerald-600 dark:text-emerald-400" },
                    { label: "Project Members", val: kpis.memberCount, color: "text-amber-600 dark:text-amber-400" },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl border p-3.5"
                      style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                    >
                      <p className="text-[11px] uppercase tracking-wider text-slate-400">{item.label}</p>
                      <p className={`text-xl font-semibold tabular-nums mt-1 ${item.color}`}>
                        {item.val}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div
              className="rounded-2xl border p-5 space-y-3.5"
              style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <LuUsers className="w-4 h-4 text-primary" />
                  <p className="soft-label">Project Team</p>
                </div>
                <span className="text-xs text-slate-400 tabular-nums">
                  {(project.admins || []).length} admins · {(project.members || []).length} members
                </span>
              </div>

              <div className="flex flex-wrap gap-2.5">
                {(project.admins || []).map((admin) => (
                  <div
                    key={`admin-${admin._id}`}
                    className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                  >
                    <Avatar
                      src={admin.profilePicture}
                      name={admin.name}
                      className="w-6 h-6 rounded-full object-cover"
                      fallbackClassName="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold bg-primary/15 text-primary"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-100">{admin.name}</span>
                    <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-primary/12 text-primary">
                      Lead
                    </span>
                  </div>
                ))}

                {(project.members || []).map((member) => (
                  <div
                    key={`member-${member._id}`}
                    className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                  >
                    <Avatar
                      src={member.profilePicture}
                      name={member.name}
                      className="w-6 h-6 rounded-full object-cover"
                      fallbackClassName="w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-semibold bg-emerald-500/15 text-emerald-600"
                    />
                    <span className="font-medium text-slate-800 dark:text-slate-100">{member.name}</span>
                    <span className="text-[10px] text-slate-400">Member</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <LuClipboardList className="w-4 h-4 text-primary" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    My Assigned Tasks in {project.name}
                  </h3>
                </div>

                <div
                  className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs"
                  style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                >
                  <LuSearch className="w-3.5 h-3.5 text-slate-400" />
                  <input
                    type="text"
                    value={taskSearch}
                    onChange={(e) => setTaskSearch(e.target.value)}
                    placeholder="Search assigned tasks..."
                    className="bg-transparent outline-none w-36 sm:w-44 text-slate-700 dark:text-slate-200 placeholder:text-slate-400"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {["All", "Pending", "In Progress", "Blocked", "Completed"].map((statusOption) => {
                  const count =
                    statusOption === "All"
                      ? tasks.length
                      : tasks.filter((t) => t.status === statusOption).length;
                  const active = taskStatusFilter === statusOption;
                  return (
                    <button
                      key={statusOption}
                      type="button"
                      onClick={() => setTaskStatusFilter(statusOption)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
                        active
                          ? "bg-primary text-white border-primary"
                          : "text-slate-600 dark:text-slate-300 hover:border-primary/40"
                      }`}
                      style={!active ? { background: "var(--surface-1)", borderColor: "var(--border-soft)" } : {}}
                    >
                      {statusOption} ({count})
                    </button>
                  );
                })}
              </div>

              {(() => {
                const visibleTasks = tasks.filter((t) => {
                  const matchesStatus = taskStatusFilter === "All" || t.status === taskStatusFilter;
                  const q = taskSearch.trim().toLowerCase();
                  const matchesQuery =
                    !q ||
                    t.title?.toLowerCase().includes(q) ||
                    t.description?.toLowerCase().includes(q);
                  return matchesStatus && matchesQuery;
                });

                if (visibleTasks.length === 0) {
                  return (
                    <div
                      className="rounded-2xl border py-12 text-center"
                      style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                    >
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                        {tasks.length === 0
                          ? "No tasks assigned to you in this project yet"
                          : "No tasks match the current filter"}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {tasks.length === 0
                          ? "Click “Create Task in Project” above to create a task for yourself or teammates."
                          : "Try clearing the search or selecting All statuses."}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {visibleTasks.map((item) => (
                      <TaskCard
                        key={item._id}
                        _id={item._id}
                        title={item.title}
                        description={item.description}
                        priority={item.priority}
                        status={item.status}
                        progress={item.progress}
                        blockerReason={item.blockerReason}
                        estimatedHours={item.estimatedHours}
                        startDate={item.startDate}
                        createdAt={item.createdAt}
                        dueDate={item.dueDate}
                        project={item.project}
                        assignedTo={item.assignedTo?.map((u) => ({
                          src: u.profilePicture,
                          name: u.name,
                        }))}
                        attachmentCount={item.attachments?.length || 0}
                        completedTodoCount={(item.todoChecklist || []).filter((t) => t.completed).length}
                        todoChecklist={item.todoChecklist || []}
                        onClick={() => navigate(`/user/task-details/${item._id}`)}
                      />
                    ))}
                  </div>
                );
              })()}
            </div>
          </>
        ) : null}
      </div>
    </DashboardLayout>
  );
};

export default MyProjectDetails;

import React, { useContext, useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  LuArrowLeft,
  LuClipboardList,
  LuExternalLink,
  LuPlus,
  LuSearch,
  LuTrash2,
  LuUserPlus,
  LuUsers,
} from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import LoadingSpinner from "../../components/LoadingSpinner";
import Avatar from "../../components/Avatar";
import Modal from "../../components/Modal";
import DeleteAlert from "../../components/DeleteAlert";
import TaskCard from "../../components/Cards/TaskCard";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { UserContext } from "../../context/userContext";

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useContext(UserContext);
  const isSuperAdmin = currentUser?.role === "super_admin";

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [kpis, setKpis] = useState(null);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showMembersModal, setShowMembersModal] = useState(false);
  const [selectedMemberIds, setSelectedMemberIds] = useState([]);
  const [selectedAdminIds, setSelectedAdminIds] = useState([]);
  const [savingMembers, setSavingMembers] = useState(false);
  const [showDeleteAlert, setShowDeleteAlert] = useState(false);
  const [taskStatusFilter, setTaskStatusFilter] = useState("All");
  const [taskSearch, setTaskSearch] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      axiosInstance.get(API_PATHS.PROJECTS.GET_BY_ID(id)),
      axiosInstance.get(API_PATHS.USERS.GET_ALL_USERS),
    ])
      .then(([projRes, usersRes]) => {
        if (!active) return;
        const data = projRes.data?.data || {};
        setProject(data.project || null);
        setTasks(data.tasks || []);
        setKpis(data.kpis || null);
        setAllUsers(usersRes.data?.data || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || "Failed to load project.");
          navigate("/admin/projects");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id, navigate]);

  const openManageMembers = () => {
    setSelectedMemberIds((project?.members || []).map((m) => m._id));
    setSelectedAdminIds((project?.admins || []).map((a) => a._id));
    setShowMembersModal(true);
  };

  const toggleSelection = (setter, userId) => {
    setter((prev) =>
      prev.includes(userId) ? prev.filter((item) => item !== userId) : [...prev, userId]
    );
  };

  const handleSaveMembers = async () => {
    setSavingMembers(true);
    try {
      const payload = {
        members: selectedMemberIds,
        ...(isSuperAdmin ? { admins: selectedAdminIds } : {}),
      };
      const res = await axiosInstance.patch(API_PATHS.PROJECTS.UPDATE_MEMBERS(id), payload);
      const updatedProject = res.data?.data;
      if (updatedProject) {
        setProject(updatedProject);
        setKpis((prev) =>
          prev
            ? {
                ...prev,
                memberCount: (updatedProject.members || []).length,
                adminCount: (updatedProject.admins || []).length,
              }
            : prev
        );
      }
      toast.success("Project team updated");
      setShowMembersModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update project members.");
    } finally {
      setSavingMembers(false);
    }
  };

  const handleDeleteProject = async () => {
    try {
      await axiosInstance.delete(API_PATHS.PROJECTS.DELETE(id));
      toast.success("Project deleted");
      navigate("/admin/projects");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete project.");
      setShowDeleteAlert(false);
    }
  };

  return (
    <DashboardLayout activeMenu="Projects">
      <div className="mt-5 mb-10 space-y-5 animate-slide-down">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => navigate("/admin/projects")}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/40 transition cursor-pointer"
            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
          >
            <LuArrowLeft className="w-4 h-4" />
            <span>Back to Projects</span>
          </button>

          {project && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={openManageMembers}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/40 transition cursor-pointer"
                style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
              >
                <LuUserPlus className="w-4 h-4" />
                <span>Manage Members</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate("/admin/create-task", {
                    state: { projectId: project._id, projectName: project.name },
                  })
                }
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-primary text-white text-xs font-semibold shadow-sm hover:bg-primary/90 transition cursor-pointer"
              >
                <LuPlus className="w-4 h-4" />
                <span>Create Task in Project</span>
              </button>

              <button
                type="button"
                onClick={() => setShowDeleteAlert(true)}
                className="p-2 rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 transition cursor-pointer"
                title="Delete project"
              >
                <LuTrash2 className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : project ? (
          <>
            {/* Project Hero + KPIs */}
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
                    { label: "Total Tasks", val: kpis.totalTasks, color: "text-slate-900 dark:text-white" },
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

            {/* Project Admins & Members */}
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

                {(project.members || []).length === 0 && (project.admins || []).length === 0 && (
                  <p className="text-xs text-slate-400">No members added to this project yet.</p>
                )}
              </div>
            </div>

            {/* Project Tasks */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <LuClipboardList className="w-4 h-4 text-primary" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    Tasks under {project.name}
                  </h3>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div
                    className="flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs"
                    style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                  >
                    <LuSearch className="w-3.5 h-3.5 text-slate-400" />
                    <input
                      type="text"
                      value={taskSearch}
                      onChange={(e) => setTaskSearch(e.target.value)}
                      placeholder="Search project tasks..."
                      className="bg-transparent outline-none w-36 sm:w-44 text-slate-700 dark:text-slate-200 placeholder:text-slate-400"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/admin/tasks?project=${project._id}`)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-primary/40 transition cursor-pointer"
                    style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                  >
                    <span>Manage & Export</span>
                    <LuExternalLink className="w-3.5 h-3.5" />
                  </button>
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
                          ? "No tasks created in this project yet"
                          : "No tasks match the current filter"}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">
                        {tasks.length === 0
                          ? "Click “Create Task in Project” above to add the first task."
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
                        onClick={() =>
                          navigate("/admin/create-task", {
                            state: { taskId: item._id, projectId: project._id },
                          })
                        }
                      />
                    ))}
                  </div>
                );
              })()}
            </div>
          </>
        ) : null}
      </div>

      <Modal
        isOpen={showMembersModal}
        onClose={() => setShowMembersModal(false)}
        title="Manage Project Members"
      >
        <div className="space-y-4">
          {isSuperAdmin && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Project Admins
              </label>
              <div
                className="max-h-32 overflow-y-auto rounded-2xl border p-2 space-y-1"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                {allUsers
                  .filter((u) => u.role === "admin")
                  .map((admin) => (
                    <label
                      key={admin._id}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                    >
                      <span className="text-slate-700 dark:text-slate-200">{admin.name}</span>
                      <input
                        type="checkbox"
                        checked={selectedAdminIds.includes(admin._id)}
                        onChange={() => toggleSelection(setSelectedAdminIds, admin._id)}
                        className="accent-blue-600"
                      />
                    </label>
                  ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Project Members ({selectedMemberIds.length} selected)
            </label>
            <div
              className="max-h-48 overflow-y-auto rounded-2xl border p-2 space-y-1"
              style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
            >
              {allUsers
                .filter((u) => u.role === "member")
                .map((member) => (
                <label
                  key={member._id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <span className="text-slate-700 dark:text-slate-200">{member.name}</span>
                  <input
                    type="checkbox"
                    checked={selectedMemberIds.includes(member._id)}
                    onChange={() => toggleSelection(setSelectedMemberIds, member._id)}
                    className="accent-blue-600"
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              disabled={savingMembers}
              onClick={handleSaveMembers}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {savingMembers ? "Saving..." : "Save Members"}
            </button>
            <button
              type="button"
              onClick={() => setShowMembersModal(false)}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={showDeleteAlert}
        onClose={() => setShowDeleteAlert(false)}
        title="Delete Project"
      >
        <DeleteAlert
          content="Are you sure you want to delete this project? Projects with existing tasks cannot be deleted."
          onDelete={handleDeleteProject}
        />
      </Modal>
    </DashboardLayout>
  );
};

export default ProjectDetails;

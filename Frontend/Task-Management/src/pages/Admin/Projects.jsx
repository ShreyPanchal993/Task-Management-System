import React, { useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LuFolderKanban, LuPlus, LuSearch, LuUsers } from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import LoadingSpinner from "../../components/LoadingSpinner";
import Modal from "../../components/Modal";
import AvatarGroup from "../../components/AvatarGroup";
import SelectDropdown from "../../components/Inputs/SelectDropdown";
import DatePickerInput from "../../components/Inputs/CustomCalendar";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";
import { UserContext } from "../../context/userContext";

const STATUS_BADGE = {
  Active: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  "On Hold": "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  Completed: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
  Archived: "bg-slate-500/12 text-slate-500 dark:text-slate-400",
};

const EMPTY_PROJECT = {
  name: "",
  description: "",
  status: "Active",
  startDate: "",
  endDate: "",
  admins: [],
  members: [],
};

const Projects = () => {
  const navigate = useNavigate();
  const { user: currentUser } = useContext(UserContext);
  const isSuperAdmin = currentUser?.role === "super_admin";

  const [projects, setProjects] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [formData, setFormData] = useState(EMPTY_PROJECT);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      axiosInstance.get(API_PATHS.PROJECTS.GET_ALL),
      axiosInstance.get(API_PATHS.USERS.GET_ALL_USERS),
    ])
      .then(([projRes, usersRes]) => {
        if (!active) return;
        setProjects(projRes.data?.data || []);
        setAllUsers(usersRes.data?.data || []);
      })
      .catch((err) => {
        if (active) {
          toast.error(err.response?.data?.message || "Failed to load projects.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const adminCandidates = useMemo(
    () => allUsers.filter((u) => u.role === "admin"),
    [allUsers]
  );

  const memberCandidates = useMemo(
    () => allUsers.filter((u) => u.role === "member"),
    [allUsers]
  );

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return projects.filter((p) => {
      const matchesQuery =
        !q ||
        p.name?.toLowerCase().includes(q) ||
        p.description?.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "All" || p.status === statusFilter;
      return matchesQuery && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  const toggleId = (field, userId) => {
    setFormData((prev) => {
      const exists = prev[field].includes(userId);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((id) => id !== userId)
          : [...prev[field], userId],
      };
    });
  };

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!formData.name.trim() || formData.name.trim().length < 2) {
      setFormError("Project name must be at least 2 characters.");
      return;
    }
    if (formData.startDate && formData.endDate && formData.endDate < formData.startDate) {
      setFormError("End date must be on or after start date.");
      return;
    }

    setFormError("");
    setSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        description: formData.description.trim(),
        status: formData.status,
        members: formData.members,
        ...(isSuperAdmin && formData.admins.length > 0 ? { admins: formData.admins } : {}),
        ...(formData.startDate ? { startDate: new Date(formData.startDate).toISOString() } : {}),
        ...(formData.endDate ? { endDate: new Date(formData.endDate).toISOString() } : {}),
      };

      const res = await axiosInstance.post(API_PATHS.PROJECTS.CREATE, payload);
      const created = res.data?.data;
      if (created) {
        setProjects((prev) => [created, ...prev]);
      }
      toast.success("Project created successfully");
      setShowCreateModal(false);
      setFormData(EMPTY_PROJECT);
    } catch (err) {
      setFormError(err.response?.data?.message || "Failed to create project.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <DashboardLayout activeMenu="Projects">
      <div className="mt-5 mb-10 animate-slide-down">
        <div className="page-header">
          <div className="flex items-center justify-between gap-3 w-full">
            <div>
              <p className="soft-label">Workspaces</p>
              <h2 className="page-title mt-2">Projects</h2>
            </div>

            <button
              type="button"
              onClick={() => {
                setFormError("");
                setFormData(EMPTY_PROJECT);
                setShowCreateModal(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold shadow-sm hover:bg-primary/90 transition cursor-pointer"
            >
              <LuPlus className="w-4 h-4" />
              <span>New Project</span>
            </button>
          </div>
        </div>

        {!loading && projects.length > 0 && (
          <div
            className="mt-4 rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
          >
            <div className="relative flex-1 max-w-sm">
              <LuSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="form-input mt-0 py-2 text-xs"
                style={{ paddingLeft: "2.5rem" }}
              />
            </div>

            <SelectDropdown
              variant="compact"
              align="right"
              ariaLabel="Filter by project status"
              value={statusFilter}
              onChange={setStatusFilter}
              options={["All", "Active", "On Hold", "Completed", "Archived"]}
            />
          </div>
        )}

        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: "rgba(40, 80, 217, 0.08)" }}
            >
              <LuFolderKanban className="text-2xl text-primary" />
            </div>
            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">
              No projects yet
            </h3>
            <p className="text-sm text-slate-400 mt-1 max-w-sm">
              Create your first project to organize members and tasks under dedicated workspaces.
            </p>
          </div>
        ) : filteredProjects.length === 0 ? (
          <div
            className="mt-4 rounded-2xl border py-12 text-center"
            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
          >
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No projects match your filters
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">
            {filteredProjects.map((project) => {
              const stats = project.taskStats || {};
              const memberAvatars = (project.members || []).map((m) => ({
                src: m.profilePicture,
                name: m.name,
              }));

              return (
                <div
                  key={project._id}
                  role="button"
                  tabIndex={0}
                  onClick={() => navigate(`/admin/projects/${project._id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/admin/projects/${project._id}`);
                    }
                  }}
                  className="group rounded-2xl border p-5 flex flex-col justify-between gap-4 cursor-pointer transition-all hover:-translate-y-0.5 hover:border-primary/40"
                  style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-white group-hover:text-primary transition-colors line-clamp-1">
                        {project.name}
                      </h3>
                      <span
                        className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full shrink-0 ${
                          STATUS_BADGE[project.status] || STATUS_BADGE.Active
                        }`}
                      >
                        {project.status}
                      </span>
                    </div>

                    <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[2rem]">
                      {project.description || "No project description provided."}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t soft-divider">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500 dark:text-slate-400">
                        Tasks ({stats.completedTasks || 0}/{stats.totalTasks || 0})
                      </span>
                      <span className="font-semibold tabular-nums text-slate-900 dark:text-white">
                        {stats.completionRate || 0}%
                      </span>
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all"
                        style={{ width: `${stats.completionRate || 0}%` }}
                      />
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div className="flex items-center gap-2">
                        {memberAvatars.length > 0 ? (
                          <AvatarGroup avatars={memberAvatars} maxVisible={4} />
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                            <LuUsers className="w-3.5 h-3.5" />
                            No members
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-400 tabular-nums">
                        {(project.members || []).length}{" "}
                        {(project.members || []).length === 1 ? "member" : "members"}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        title="Create Project"
      >
        <form onSubmit={handleCreateProject} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Project Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
              placeholder="e.g. Ecommerce Platform"
              className="form-input mt-0"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Description
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) => setFormData((prev) => ({ ...prev, description: e.target.value }))}
              placeholder="Scope, goals, and deliverables..."
              className="form-input mt-0"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Status
              </label>
              <SelectDropdown
                variant="form"
                ariaLabel="Project status"
                value={formData.status}
                onChange={(val) => setFormData((prev) => ({ ...prev, status: val }))}
                options={["Active", "On Hold", "Completed"]}
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Start Date
              </label>
              <DatePickerInput
                value={formData.startDate}
                onChange={(iso) => setFormData((prev) => ({ ...prev, startDate: iso }))}
                placeholder="Optional"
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
                placeholder="Optional"
              />
            </div>
          </div>

          {isSuperAdmin && adminCandidates.length > 0 && (
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Project Admins
              </label>
              <div
                className="max-h-28 overflow-y-auto rounded-2xl border p-2 space-y-1"
                style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
              >
                {adminCandidates.map((admin) => (
                  <label
                    key={admin._id}
                    className="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                  >
                    <span className="text-slate-700 dark:text-slate-200">{admin.name}</span>
                    <input
                      type="checkbox"
                      checked={formData.admins.includes(admin._id)}
                      onChange={() => toggleId("admins", admin._id)}
                      className="accent-blue-600"
                    />
                  </label>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Project Members ({formData.members.length} selected)
            </label>
            <div
              className="max-h-36 overflow-y-auto rounded-2xl border p-2 space-y-1"
              style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
            >
              {memberCandidates.map((member) => (
                <label
                  key={member._id}
                  className="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs cursor-pointer hover:bg-black/5 dark:hover:bg-white/5"
                >
                  <span className="text-slate-700 dark:text-slate-200">
                    {member.name}{" "}
                    <span className="text-slate-400">({member.role})</span>
                  </span>
                  <input
                    type="checkbox"
                    checked={formData.members.includes(member._id)}
                    onChange={() => toggleId("members", member._id)}
                    className="accent-blue-600"
                  />
                </label>
              ))}
            </div>
          </div>

          {formError && (
            <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
              {formError}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {submitting ? "Creating..." : "Create Project"}
            </button>
            <button
              type="button"
              onClick={() => setShowCreateModal(false)}
              className="btn-secondary flex-1"
            >
              Cancel
            </button>
          </div>
        </form>
      </Modal>
    </DashboardLayout>
  );
};

export default Projects;

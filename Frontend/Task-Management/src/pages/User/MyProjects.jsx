import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { LuFolderKanban, LuSearch, LuUsers } from "react-icons/lu";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import LoadingSpinner from "../../components/LoadingSpinner";
import AvatarGroup from "../../components/AvatarGroup";
import SelectDropdown from "../../components/Inputs/SelectDropdown";
import axiosInstance from "../../utils/axiosInstance";
import { API_PATHS } from "../../utils/apiPaths";

const STATUS_BADGE = {
  Active: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
  "On Hold": "bg-amber-500/12 text-amber-600 dark:text-amber-400",
  Completed: "bg-blue-500/12 text-blue-600 dark:text-blue-400",
  Archived: "bg-slate-500/15 text-slate-500 dark:text-slate-400",
};

const MyProjects = () => {
  const navigate = useNavigate();
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(API_PATHS.PROJECTS.GET_ALL)
      .then((res) => {
        if (active) {
          setProjects(res.data?.data || []);
        }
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

  return (
    <DashboardLayout activeMenu="My Projects">
      <div className="mt-5 mb-10 animate-slide-down">
        <div className="page-header">
          <div>
            <p className="soft-label">Workspaces</p>
            <h2 className="page-title mt-2">My Projects</h2>
          </div>
        </div>

        <div
          className="rounded-2xl border p-3.5 sm:p-4 mt-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between"
          style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
        >
          <div className="relative flex-1 max-w-md">
            <LuSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-sm" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search my projects..."
              className="form-input !pl-10 !py-2.5 text-sm"
            />
          </div>

          <div className="w-full sm:w-44">
            <SelectDropdown
              options={[
                { label: "All Statuses", value: "All" },
                { label: "Active", value: "Active" },
                { label: "On Hold", value: "On Hold" },
                { label: "Completed", value: "Completed" },
                { label: "Archived", value: "Archived" },
              ]}
              value={statusFilter}
              onChange={setStatusFilter}
              placeholder="Filter status"
            />
          </div>
        </div>

        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : projects.length === 0 ? (
          <div
            className="mt-6 rounded-3xl border py-16 px-6 text-center"
            style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}
          >
            <div className="w-12 h-12 rounded-2xl mx-auto mb-3 flex items-center justify-center bg-primary/10 text-primary">
              <LuFolderKanban className="w-6 h-6" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              No projects assigned yet
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
              You will see projects here once an Admin or Super Admin adds you to a project.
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
                  onClick={() => navigate(`/user/projects/${project._id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      navigate(`/user/projects/${project._id}`);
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
                        Project Progress ({stats.completedTasks || 0}/{stats.totalTasks || 0})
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
    </DashboardLayout>
  );
};

export default MyProjects;

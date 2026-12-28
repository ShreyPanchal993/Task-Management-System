import React, { useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUserAuth } from "../../hooks/useUserAuth";
import { UserContext } from "../../context/userContext";
import DashboardLayout from "../../components/layouts/DashboardLayout";
import axiosInstance from "../../utils/axiosInstance.js";
import { API_PATHS } from "../../utils/apiPaths.js";
import moment from "moment";
import { addThousandSeparator } from "../../utils/helper.js";
import InfoCard from "../../components/Cards/InfoCard";
import ExecutionRiskPanel from "../../components/Cards/ExecutionRiskPanel";
import { LuArrowRight } from "react-icons/lu";
import TaskListTable from "../../components/TaskListTable";
import CustomPieChart from "../../components/Charts/CustomPieChart";
import CustomBarChart from "../../components/Charts/CustomBarChart";
import { ProjectTaskBreakdownChart, ProjectCompletionChart } from "../../components/Charts/ProjectCharts";
import LoadingSpinner from "../../components/LoadingSpinner";
import toast from "react-hot-toast";

const COLORS = ["#F59E0B", "#0EA5E9", "#F43F5E", "#10B981"];

const Dashboard = () => {
  useUserAuth();

  const { user } = useContext(UserContext);
  const navigate = useNavigate();

  const [dashboardData, setDashboardData] = useState(null);
  const [pieChartData, setPieChartData] = useState([]);
  const [barChartData, setBarChartData] = useState([]);
  const [loading, setLoading] = useState(true);

  const getGreeting = () => {
    const hour = moment().hour();
    if (hour < 12) return "Good Morning";
    if (hour < 18) return "Good Afternoon";
    return "Good Evening";
  };

  const prepareChartData = (data) => {
    const taskDistribution = data?.taskDistribution || null;
    const taskPriorityLevel = data?.taskPriorityLevel || null;

    setPieChartData([
      { status: "Pending", count: taskDistribution?.Pending || 0 },
      { status: "In Progress", count: taskDistribution?.InProgress || 0 },
      { status: "Blocked", count: taskDistribution?.Blocked || 0 },
      { status: "Completed", count: taskDistribution?.Completed || 0 },
    ]);

    setBarChartData([
      { priority: "Low", count: taskPriorityLevel?.Low || 0 },
      { priority: "Medium", count: taskPriorityLevel?.Medium || 0 },
      { priority: "High", count: taskPriorityLevel?.High || 0 },
    ]);
  };

  const onSeeMore = () => {
    navigate("/admin/tasks");
  };

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(API_PATHS.TASKS.GET_DASHBOARD_DATA)
      .then((response) => {
        if (active && response.data?.data) {
          setDashboardData(response.data.data);
          prepareChartData(response.data.data?.charts || null);
        }
      })
      .catch((error) => {
        if (active) {
          toast.error(error.response?.data?.message || "Failed to load dashboard data.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <DashboardLayout activeMenu={"Dashboard"}>
      {loading ? <LoadingSpinner /> : (
        <>
          <div className="card my-5 animate-slide-up stagger-1">
            <div className="page-header mb-0">
              <div className="col-span-3">
                <p className="soft-label">Overview</p>
                <h2 className="page-title mt-2">{getGreeting()}, {user?.name}</h2>
                <p className="page-subtitle mt-2">
                  {moment().format("dddd Do MMMM YYYY")}
                </p>
              </div>

              <div className="rounded-[24px] border px-4 py-3 text-sm text-slate-600 dark:text-slate-300" style={{ background: "var(--surface-1)", borderColor: "var(--border-soft)" }}>
                Delivery health, blockers, and team execution in one place.
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 md:gap-4 mt-5">
              <InfoCard
                label="Total Tasks"
                value={addThousandSeparator(
                  dashboardData?.charts?.taskDistribution?.All || 0
                )}
                color="bg-primary"
              />

              <InfoCard
                label="Pending"
                value={addThousandSeparator(
                  dashboardData?.charts?.taskDistribution?.Pending || 0
                )}
                color="bg-amber-500"
              />

              <InfoCard
                label="In Progress"
                value={addThousandSeparator(
                  dashboardData?.charts?.taskDistribution?.InProgress || 0
                )}
                color="bg-sky-500"
              />

              <InfoCard
                label="Blocked"
                value={addThousandSeparator(
                  dashboardData?.charts?.taskDistribution?.Blocked || 0
                )}
                color="bg-rose-500"
              />

              <InfoCard
                label="Completed"
                value={addThousandSeparator(
                  dashboardData?.charts?.taskDistribution?.Completed || 0
                )}
                color="bg-emerald-500"
              />
            </div>
          </div>

          <ExecutionRiskPanel
            riskSummary={dashboardData?.riskSummary}
            attentionTasks={dashboardData?.attentionTasks}
            emptySubtext="Your team has zero blocked, overdue, or stalling tasks right now."
          />

          {/* Project-Level KPIs */}
          {dashboardData?.projectSummary && (
            <div className="card my-4 md:my-6 animate-slide-up stagger-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="soft-label">Project Portfolio</p>
                  <h5 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    Project-Level KPIs
                  </h5>
                </div>
                <button
                  type="button"
                  className="card-btn"
                  onClick={() => navigate("/admin/projects")}
                >
                  View All Projects <LuArrowRight className="text-base" />
                </button>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mt-4">
                <InfoCard
                  label="Total Projects"
                  value={addThousandSeparator(dashboardData.projectSummary.totalProjects || 0)}
                  color="bg-primary"
                />
                <InfoCard
                  label="Active Projects"
                  value={addThousandSeparator(dashboardData.projectSummary.activeProjects || 0)}
                  color="bg-sky-500"
                />
                <InfoCard
                  label="Completed Projects"
                  value={addThousandSeparator(dashboardData.projectSummary.completedProjects || 0)}
                  color="bg-emerald-500"
                />
                <InfoCard
                  label="Avg Completion"
                  value={`${dashboardData.projectSummary.avgCompletionRate || 0}%`}
                  color="bg-amber-500"
                />
              </div>

              {dashboardData.projectSummary.projects?.length > 0 && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
                  <div
                    className="rounded-2xl border p-4"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                  >
                    <div className="flex items-center justify-between">
                      <h6 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Project Task Breakdown
                      </h6>
                      <span className="text-[11px] text-slate-400">Click a bar to open project</span>
                    </div>
                    <ProjectTaskBreakdownChart
                      projects={dashboardData.projectSummary.projects}
                      onProjectClick={(projectId) => navigate(`/admin/projects/${projectId}`)}
                    />
                  </div>

                  <div
                    className="rounded-2xl border p-4"
                    style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                  >
                    <div className="flex items-center justify-between">
                      <h6 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        Project Completion Rate (%)
                      </h6>
                      <span className="text-[11px] text-slate-400">0% – 100%</span>
                    </div>
                    <ProjectCompletionChart
                      projects={dashboardData.projectSummary.projects}
                      onProjectClick={(projectId) => navigate(`/admin/projects/${projectId}`)}
                    />
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 my-4 md:my-6">
            <div className="animate-slide-up stagger-3">
              <div className="card">
                <div className="flex items-center justify-between">
                  <h5 className="font-semibold text-slate-900 dark:text-slate-100">Task Distribution</h5>
                </div>

                <CustomPieChart
                  data={pieChartData}
                  colors={COLORS}
                />
              </div>
            </div>

            <div className="animate-slide-up stagger-4">
              <div className="card">
                <div className="flex items-center justify-between">
                  <h5 className="font-semibold text-slate-900 dark:text-slate-100">Task Priority Levels</h5>
                </div>

                <CustomBarChart
                  data={barChartData}
                />
              </div>
            </div>
          </div>

          <div className="w-full my-4 md:my-6">
            <div className="animate-slide-up stagger-5">
              <div className="card">
                <div className="flex items-center justify-between">
                  <h5 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Recent Tasks</h5>
                  <button className="card-btn" onClick={onSeeMore}>
                    See All <LuArrowRight className="text-base" />
                  </button>
                </div>

                <TaskListTable
                  tableData={dashboardData?.recentTasks || []}
                  onRowClick={(task) => navigate(`/user/task-details/${task._id}`)}
                />
              </div>
            </div>
          </div>
        </>
      )}
    </DashboardLayout>
  );
};

export default Dashboard;

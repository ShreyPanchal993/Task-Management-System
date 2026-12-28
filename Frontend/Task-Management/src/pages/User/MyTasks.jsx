import React, { useEffect, useState } from 'react'
import DashboardLayout from '../../components/layouts/DashboardLayout'
import { useNavigate } from 'react-router-dom';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';
import TaskStatusTabs from '../../components/TaskStatusTabs';
import TaskCard from '../../components/Cards/TaskCard';
import LoadingSpinner from '../../components/LoadingSpinner';
import toast from 'react-hot-toast';
import { LuClipboardList } from 'react-icons/lu';
import { buildStatusTabs } from '../../utils/taskHelpers';

const MyTasks = () => {
  const [allTasks, setAllTasks] = useState([]);
  const [tabs, setTabs] = useState([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const [loading, setLoading] = useState(true);

  const navigate = useNavigate();

  const handleClick = (taskId) => {
    navigate(`/user/task-details/${taskId}`);
  };

  const totalTaskCount = tabs[0]?.count || 0;

  useEffect(() => {
    let active = true;
    const params = filterStatus === "All" ? {} : { status: filterStatus };
    axiosInstance
      .get(API_PATHS.TASKS.GET_ALL_TASKS, { params })
      .then((response) => {
        if (!active) return;
        const data = response.data?.data || {};
        setAllTasks(data.tasks || []);
        setTabs(buildStatusTabs(data.statusSummary || {}));
      })
      .catch((error) => {
        if (active) {
          toast.error(error.response?.data?.message || "Failed to load tasks.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filterStatus]);

  return (
    <DashboardLayout activeMenu="My Tasks">
      <div className="my-5 animate-slide-down">
        <div className="page-header">
          <div>
            <p className="soft-label">Assignments</p>
            <h2 className="page-title mt-2">My Tasks</h2>
          </div>

          {totalTaskCount > 0 && (
            <TaskStatusTabs
              tabs={tabs}
              activeTab={filterStatus}
              setActiveTab={setFilterStatus}
            />
          )}
        </div>

        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : totalTaskCount === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: "rgba(40, 80, 217, 0.08)" }}
            >
              <LuClipboardList className="text-2xl text-primary" />
            </div>
            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">No tasks assigned yet</h3>
            <p className="text-sm text-slate-400 mt-1">Tasks assigned to you will appear here.</p>
          </div>
        ) : allTasks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: "rgba(40, 80, 217, 0.08)" }}
            >
              <LuClipboardList className="text-2xl text-primary" />
            </div>
            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">No tasks in this status</h3>
            <p className="text-sm text-slate-400 mt-1">Try a different filter.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 mt-4">
            {allTasks.map((item, index) => (
              <div
                key={item._id}
                className="animate-scale-in"
                style={{ animationDelay: `${Math.min(index, 8) * 0.05}s` }}
              >
                <TaskCard
                  _id={item._id}
                  title={item.title}
                  description={item.description}
                  priority={item.priority}
                  status={item.status}
                  progress={item.progress}
                  blockerReason={item.blockerReason}
                  estimatedHours={item.estimatedHours}
                  project={item.project}
                  startDate={item.startDate}
                  createdAt={item.createdAt}
                  dueDate={item.dueDate}
                  assignedTo={item.assignedTo?.map((u) => ({
                    src: u.profilePicture,
                    name: u.name,
                  }))}
                  attachmentCount={item.attachments?.length || 0}
                  completedTodoCount={item.completedTodoCount || 0}
                  todoChecklist={item.todoChecklist || []}
                  onClick={() => handleClick(item._id)}
                />
              </div>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default MyTasks;

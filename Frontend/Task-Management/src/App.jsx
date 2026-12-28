import React, { Suspense, lazy, useContext } from "react";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Outlet,
  Navigate
} from "react-router-dom";
import { Toaster } from "react-hot-toast";

import LandingPage from "./pages/Public/LandingPage";
import LoadingSpinner from "./components/LoadingSpinner";
import PrivateRoute from "./routes/PrivateRoute";
import UserProvider, { UserContext } from "./context/userContext";
import { ThemeProvider } from "./context/ThemeContext";

const Login = lazy(() => import("./pages/Auth/Login"));
const SignUp = lazy(() => import("./pages/Auth/SignUp"));
const AcceptInvite = lazy(() => import("./pages/Auth/AcceptInvite"));
const Dashboard = lazy(() => import("./pages/Admin/Dashboard"));
const Projects = lazy(() => import("./pages/Admin/Projects"));
const ProjectDetails = lazy(() => import("./pages/Admin/ProjectDetails"));
const ManageTasks = lazy(() => import("./pages/Admin/ManageTasks"));
const CreateTask = lazy(() => import("./pages/Admin/CreateTask"));
const ManageUsers = lazy(() => import("./pages/Admin/ManageUsers"));
const UserDashboard = lazy(() => import("./pages/User/UserDashboard"));
const MyProjects = lazy(() => import("./pages/User/MyProjects"));
const MyProjectDetails = lazy(() => import("./pages/User/MyProjectDetails"));
const MyTasks = lazy(() => import("./pages/User/MyTasks"));
const ViewTaskDetails = lazy(() => import("./pages/User/ViewTaskDetails"));
const TaskTimeline = lazy(() => import("./pages/Shared/TaskTimeline"));

const App = () => {
  return (
    <ThemeProvider>
      <UserProvider>
        <div>
          <Router>
            <Suspense fallback={<LoadingSpinner fullScreen className="min-h-screen" />}>
              <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<Login />} />
              <Route path="/signUp" element={<SignUp />} />
              <Route path="/accept-invite" element={<AcceptInvite />} />
              <Route path="/app" element={<Root />} />

              {/* Admin Routes */}
              <Route element={<PrivateRoute allowedRoles={["admin", "super_admin"]} />}>
                <Route path="/admin/dashboard" element={<Dashboard />} />
                <Route path="/admin/projects" element={<Projects />} />
                <Route path="/admin/projects/:id" element={<ProjectDetails />} />
                <Route path="/admin/tasks" element={<ManageTasks />} />
                <Route path="/admin/create-task" element={<CreateTask />} />
                <Route path="/admin/users" element={<ManageUsers />} />
              </Route>

              {/* Shared Authenticated Routes (Member, Admin, Super Admin) */}
              <Route element={<PrivateRoute allowedRoles={["member", "admin", "super_admin"]} />}>
                <Route path="/user/dashboard" element={<UserDashboard />} />
                <Route path="/user/projects" element={<MyProjects />} />
                <Route path="/user/projects/:id" element={<MyProjectDetails />} />
                <Route path="/user/create-task" element={<CreateTask />} />
                <Route path="/user/tasks" element={<MyTasks />} />
                <Route path="/user/task-details/:id" element={<ViewTaskDetails />} />
                <Route path="/timeline" element={<TaskTimeline />} />
              </Route>

              {/* Default Route */}
              <Route path="*" element={<Navigate to="/" />} />
              </Routes>
            </Suspense>
          </Router>
        </div>

        <Toaster
          toastOptions={{
            className: "",
            style: {
              fontSize: "13px",
              background: "var(--surface-1)",
              color: "var(--text-strong)",
              border: "1px solid var(--border-soft)",
              backdropFilter: "blur(12px)",
            }
          }}
        />
      </UserProvider>
    </ThemeProvider>
  )
}

export default App;

const Root = () => {
  const { user, loading } = useContext(UserContext);

  if (loading) return <Outlet />

  if (!user) {
    return <Navigate to="/" replace />;
  }

  return <Navigate to={user.role === "admin" || user.role === "super_admin" ? "/admin/dashboard" : "/user/dashboard"} />;
}

const configuredBaseUrl = import.meta.env.VITE_API_BASE_URL?.trim();

export const BASE_URL = configuredBaseUrl || (import.meta.env.PROD ? "" : "http://localhost:8000");

export const API_PATHS = {
    AUTH: {
        CSRF_TOKEN: "/api/auth/csrf-token", // Get CSRF token cookie
        REGISTER: "/api/auth/register", // Register API endpoint
        LOGIN: "/api/auth/login", // Login API endpoint
        LOGOUT: "/api/auth/logout", // Logout API endpoint
        REFRESH_TOKEN: "/api/auth/refresh-token", // Refresh token API endpoint
        GET_PROFILE: "/api/auth/profile", // Get user profile API endpoint
        MFA_SETUP: "/api/auth/mfa/setup",
        MFA_ENABLE: "/api/auth/mfa/enable",
        MFA_DISABLE: "/api/auth/mfa/disable",
        MFA_VERIFY: "/api/auth/mfa/verify",
        VALIDATE_INVITE: "/api/auth/validate-invite",
        ACCEPT_INVITE: "/api/auth/accept-invite",
    },

    IMAGE: {
        UPLOAD_IMAGE: "/api/auth/upload-image", // Upload image API endpoint
        GET_IMAGE: (key) => `/api/auth/image/${key}`, // Get signed URL for an image
        GET_IMAGE_FILE: (key) => `/api/auth/image-file/${key}`, // Stream image bytes via backend without ?token= query
        DELETE_IMAGE: (key) => `/api/auth/image/${key}`, // Delete an image from storage
    },

    USERS: {
        GET_ALL_USERS: "/api/users", // Get all users API endpoint (Admin only)
        GET_USER_BY_ID: (userId) => `/api/users/${userId}`, // Get user by ID API endpoint
        GET_USER_ANALYTICS: (userId) => `/api/users/${userId}/analytics`, // Get user KPIs & analytics
        INVITE_USER: "/api/users/invite", // Invite/create user via encrypted email code
        CREATE_USER: "/api/users", // Create user API endpoint (Admin only)
        UPDATE_USER: (userId) => `/api/users/${userId}`, // Update user API endpoint
        UPDATE_USER_ROLE: (userId) => `/api/users/${userId}/role`,
        DELETE_USER: (userId) => `/api/users/${userId}`, // Delete user API endpoint
    },

    TASKS: {
        GET_DASHBOARD_DATA: "/api/tasks/dashboard-data", // Get dashboard data API endpoint
        GET_USER_DASHBOARD_DATA: "/api/tasks/user-dashboard-data", // Get user-specific dashboard data API endpoint
        GET_ALL_TASKS: "/api/tasks", // Get all tasks API endpoint (Admin: all; User: only assigned tasks)
        GET_TASK_BY_ID: (taskId) => `/api/tasks/${taskId}`, // Get task by ID API endpoint
        CREATE_TASK: "/api/tasks", // Create task API endpoint (Admin only)
        UPDATE_TASK: (taskId) => `/api/tasks/${taskId}`, // Update task API endpoint
        DELETE_TASK: (taskId) => `/api/tasks/${taskId}`, // Delete task API endpoint

        UPDATE_TASK_STATUS: (taskId) => `/api/tasks/${taskId}/status`, // Update task status API endpoint
        UPDATE_TASK_BLOCKER: (taskId) => `/api/tasks/${taskId}/blocker`, // Flag or resolve task blocker
        UPDATE_TODO_CHECKLIST: (taskId) => `/api/tasks/${taskId}/todo`, // Update task to-do checklist API endpoint
    },

    REPORTS: {
        EXPORT_TASKS: "/api/reports/export/tasks", // Export tasks API endpoint
        EXPORT_USERS: "/api/reports/export/users", // Export users API endpoint
    },

    TIMELINE: {
        GET_TIMELINE: "/api/timeline",
        CREATE_BIFURCATION: "/api/timeline",
        UPDATE_BIFURCATION: (id) => `/api/timeline/${id}`,
        DELETE_BIFURCATION: (id) => `/api/timeline/${id}`,
    },

    NOTIFICATIONS: {
        GET_ALL: "/api/notifications",
        STREAM: "/api/notifications/stream",
        MARK_READ: (id) => `/api/notifications/${id}/read`,
        MARK_ALL_READ: "/api/notifications/read-all",
        DELETE: (id) => `/api/notifications/${id}`,
    },

    PROJECTS: {
        GET_ALL: "/api/projects",
        CREATE: "/api/projects",
        GET_BY_ID: (id) => `/api/projects/${id}`,
        UPDATE: (id) => `/api/projects/${id}`,
        UPDATE_MEMBERS: (id) => `/api/projects/${id}/members`,
        DELETE: (id) => `/api/projects/${id}`,
    },
};

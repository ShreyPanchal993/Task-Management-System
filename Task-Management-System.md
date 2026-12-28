# Trackora

A full-stack task management application with role-based access control, real-time task tracking, and comprehensive reporting features.

## Features

### Admin Features
- **Dashboard Analytics & Execution Risk Radar**: View task distribution (including `Blocked`), priority levels, statistics, and prioritized `Blockers, Overdue & At-Risk` tasks
- **Task Management**: Create, update, and delete tasks with optional `Estimated Hours`
- **Live Workload & Capacity Balancing**: View each team member's active/overdue/blocked counts, estimated hours, and `Light` / `Balanced` / `Heavy` load status when assigning tasks or browsing Team Members
- **Team Management**: View team members with their task statistics and workload capacity
- **Task Assignment**: Assign tasks to multiple team members with live overload warnings
- **Reports**: Export tasks (including progress, estimated hours, and blocker reasons) and user reports (including blocked task counts) to Excel
- **User Monitoring**: Track pending, in-progress, blocked, overdue, and completed tasks per user
- **Member-Bifurcated Timeline**: Inspect and manage task bifurcations across all members (`7d`/`14d` swimlanes, planned hours, and high-load day collision alerts)

### User Features
- **Personal Dashboard & Risk Radar**: View assigned tasks, personal statistics, and personal blocked/overdue/slipping/stale tasks
- **Task Details & Activity Timeline**: View complete task information, attachments, due countdown, estimated effort, and chronological execution history
- **Blocker Tracking**: Flag a task as `Blocked` with a reason or resolve an active blocker to resume progress
- **Todo Checklist**: Mark todo items as complete/incomplete
- **Task Status**: Update task status (`Pending`, `In Progress`, `Blocked`, `Completed`)
- **Progress Tracking**: Automatic progress calculation based on checklist completion
- **Personal Task Timeline**: Add, update, and delete personal timeline bifurcations across dates for assigned tasks (restricted to own schedule)

### General Features
- **Authentication**: Secure JWT-based authentication
- **Profile Management**: Upload and manage profile pictures and email notification preferences (`assignments`, `blockers`, `dueReminders`)
- **Email & In-App Notifications (Google SMTP + Bell Center)**: Automatic non-blocking email and in-app notifications (`NotificationBell` in Navbar) for task assignments, blocker flags/resolutions, and 24-hour due-soon reminders
- **Task Priorities**: Low, Medium, High priority levels
- **Due Date Tracking**: Monitor overdue tasks
- **File Attachments**: Add links/attachments to tasks
- **Responsive Design & Custom Calendar**: Mobile-friendly interface with a unified custom calendar (`CustomCalendar.jsx`) used across task creation and timeline scheduling in both Light and Dark themes

## Tech Stack

### Backend
- **Node.js** with Express.js
- **MongoDB** with Mongoose ODM
- **JWT** for authentication
- **Nodemailer** for Google SMTP email notifications & reminders
- **ExcelJS** for report generation
- **bcryptjs** for password hashing

### Frontend
- **React** 19.2.0
- **Vite** for build tooling
- **Tailwind CSS** for styling
- **React Router** for navigation
- **Axios** for API calls
- **Recharts** for data visualization
- **React Hot Toast** for notifications
- **Moment.js** for date formatting

## Project Structure

```
Task Management Project/
├── Backend/
│   ├── src/
│   │   ├── config/          # Database configuration
│   │   ├── constants/       # Application constants
│   │   ├── controllers/     # Request handlers
│   │   ├── middlewares/     # Auth & upload middlewares
│   │   ├── models/          # MongoDB schemas
│   │   ├── repositories/    # Database operations
│   │   ├── routes/          # API routes
│   │   ├── services/        # Business logic
│   │   ├── uploads/         # Uploaded files
│   │   └── index.js         # Entry point
│   ├── .env                 # Environment variables
│   └── package.json
│
└── Frontend/
    └── Task-Management/
        ├── src/
        │   ├── components/  # Reusable components
        │   ├── context/     # React context
        │   ├── hooks/       # Custom hooks
        │   ├── pages/       # Page components
        │   ├── routes/      # Route configuration
        │   ├── utils/       # Utility functions
        │   └── App.jsx      # Main component
        └── package.json
```

## Installation

### Prerequisites
- Node.js (v16 or higher)
- MongoDB (running locally or remote)
- npm or yarn

### Backend Setup

1. Navigate to the backend directory:
```bash
cd Backend
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file with the following variables:
```env
MONGO_URI=mongodb://localhost:27017/tms
ADMIN_INVITE_TOKEN=your_admin_invite_token
JWT_SECRET=your_jwt_secret_key
PORT=8000
CLIENT_URL=http://localhost:5173
```

4. Start the server:
```bash
# Development mode
npm run dev

# Production mode
npm start
```

The backend will run on `http://localhost:8000`

### Frontend Setup

1. Navigate to the frontend directory:
```bash
cd Frontend/Task-Management
```

2. Install dependencies:
```bash
npm install
```

3. Update the API base URL in `src/utils/apiPaths.js`:
```javascript
export const BASE_URL = "http://localhost:8000";
```

4. Start the development server:
```bash
npm run dev
```

The frontend will run on `http://localhost:5173`

## API Endpoints

### Health Check
- `GET /api/health` or `GET /health` - Server health check & uptime status

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login (returns `mfaRequired` challenge when TOTP MFA is enabled)
- `POST /api/auth/mfa/verify` - Verify 6-digit TOTP or single-use backup code to complete MFA login
- `POST /api/auth/mfa/setup` - Initialize TOTP MFA setup (returns QR code and setup key)
- `POST /api/auth/mfa/enable` - Confirm 6-digit TOTP code to enable MFA and generate 8 backup codes
- `POST /api/auth/mfa/disable` - Disable MFA after verifying password and TOTP/backup code
- `POST /api/auth/validate-invite` - Decrypt and validate an encrypted member invitation code via CSRF-protected POST body
- `POST /api/auth/accept-invite` - Validate invitation code, set password, activate account, and sign in
- `GET /api/auth/profile` - Get user profile
- `PATCH /api/auth/profile` - Update user profile
- `POST /api/auth/upload-image` - Upload profile picture

### Projects
- `GET /api/projects` - List projects (all for Super Admin, led projects for Admin, joined projects for Member)
- `POST /api/projects` - Create a new project (Admin / Super Admin)
- `GET /api/projects/:id` - Get project details, KPIs, team members, and project tasks
- `PATCH /api/projects/:id` - Update project details (Project Admin / Super Admin)
- `PATCH /api/projects/:id/members` - Manage project members (Project Admin / Super Admin) and project admins (Super Admin)
- `DELETE /api/projects/:id` - Delete an empty project (Project Admin / Super Admin)

### Tasks
- `GET /api/tasks` - Get all tasks (filtered by role)
- `GET /api/tasks/:id` - Get task by ID
- `POST /api/tasks` - Create task (Admin only)
- `PUT /api/tasks/:id` - Update task
- `DELETE /api/tasks/:id` - Delete task (Admin only)
- `PUT /api/tasks/:id/status` - Update task status (`Pending`, `In Progress`, `Blocked`, `Completed`)
- `PUT /api/tasks/:id/blocker` - Flag a task as blocked with a reason or resolve an active blocker
- `PUT /api/tasks/:id/todo` - Update todo checklist
- `GET /api/tasks/dashboard-data` - Get admin dashboard data
- `GET /api/tasks/user-dashboard-data` - Get user dashboard data

### Timeline Bifurcations
- `GET /api/timeline` - Fetch timeline bifurcations (`member` sees only own; `admin`/`super_admin` see all or filter by `memberId`)
- `POST /api/timeline` - Create a timeline bifurcation (`member` for self on assigned tasks; `admin`/`super_admin` for any member)
- `PUT /api/timeline/:id` - Update a timeline bifurcation (own for `member`; any for `admin`/`super_admin`)
- `DELETE /api/timeline/:id` - Delete a timeline bifurcation (own for `member`; any for `admin`/`super_admin`)

### Notifications
- `GET /api/notifications` - Fetch user's in-app notifications and unread count
- `GET /api/notifications/stream` - Server-Sent Events (SSE) stream for real-time one-way notification push
- `PATCH /api/notifications/read-all` - Mark all notifications as read
- `PATCH /api/notifications/:id/read` - Mark a notification as read
- `DELETE /api/notifications/:id` - Delete a notification

### Users
- `GET /api/users` - Get all users (with workload counts)
- `POST /api/users/invite` - Invite/create a member (or admin for Super Admin) and email an AES-256-GCM encrypted invitation code
- `GET /api/users/:id/analytics` - Get member KPIs, status/priority breakdown, risk tasks, and timeline slices (Admin/Super Admin only)
- `GET /api/users/:id` - Get user by ID

### Reports
- `GET /api/reports/export/tasks` - Export tasks to Excel (Admin only)
- `GET /api/reports/export/users` - Export users to Excel (Admin only)

## User Roles

### Admin
- Full access to all features
- Can create, update, and delete tasks
- Can view all users and their statistics
- Can export reports
- Register with `ADMIN_INVITE_TOKEN`

### Member
- Can view assigned tasks
- Can update task status and checklist
- Can view personal dashboard
- Register without invite token

## Default Admin Registration

To create an admin account, use the `ADMIN_INVITE_TOKEN` from your `.env` file during registration.

## Environment Variables

### Backend (.env)
```env
MONGO_URI=your_mongo_db
ADMIN_INVITE_TOKEN=your_secure_token
JWT_SECRET=your_jwt_secret
PORT=8000
CLIENT_URL=http://localhost:5173
```

## Features in Detail

### Task Status Flow
1. **Pending** - Initial state
2. **In Progress** - When any todo item is checked (or resumed from Blocked)
3. **Blocked** - When progress is paused by a documented blocker (`blockerReason`, `blockedBy`, `blockedAt`)
4. **Completed** - When all todo items are checked (100% progress) or marked complete (clears any active blocker)

### Progress Calculation
- Automatically calculated based on completed todo items
- Formula: `(completed items / total items) * 100`
- Updates task status based on progress (preserves `Blocked` status until resolved or 100% completed)

### File Upload
- Profile pictures stored in **Supabase Storage** (`profile-pictures` bucket) via `supabaseStorageService.js`
- Served via signed URLs (with public URL fallback)
- Supported formats: JPG, JPEG, PNG

### Reports
- Excel format (.xlsx)
- Tasks report includes: ID, title, description, priority, status, progress (%), estimated hours, blocker reason, due date, assigned users
- Users report includes: name, email, total tasks, pending, in-progress, blocked, completed counts

## Security Features
- JWT-based authentication (`httpOnly` cookies + CSRF protection)
- 4-attempt temporary account lockout on login (`failedLoginAttempts` and `lockUntil` on `User` model; returns `401` with remaining attempts on failures 1–3, `423 Locked` for 15 minutes on the 4th failed attempt, and resets on successful login)
- TOTP Two-Factor Authentication (RFC 6238 via `otplib` + `qrcode`) with AES-256-GCM encrypted secrets (`MFA_ENCRYPTION_KEY`), 8 single-use SHA-256 hashed backup codes (atomically consumed), TOTP time-step replay protection (`mfaLastUsedStep`), short-lived `mfa_verify` challenge JWTs, and 4-attempt MFA lockout
- Encrypted Member Invitations (`inviteSecurity.js`) using AES-256-GCM encrypted payloads, 24-hour expiry, SHA-256 `timingSafeEqual` single-use verification, pending-account login blocking, and Super Admin-only admin-invite RBAC
- Cloudflare Turnstile bot protection on Sign In and Sign Up (`verifyTurnstileToken` middleware + theme-aware `TurnstileWidget`)
- Password hashing with bcryptjs
- Protected routes with middleware
- Role-based access control
- CORS configuration

## Contributing
1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License
ISC

## Author
Task Management System

## Support
For issues and questions, please create an issue in the repository.

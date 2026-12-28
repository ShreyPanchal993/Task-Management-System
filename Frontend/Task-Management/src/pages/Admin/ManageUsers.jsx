import React, { useContext, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '../../components/layouts/DashboardLayout';
import axiosInstance from '../../utils/axiosInstance';
import { API_PATHS } from '../../utils/apiPaths';
import { LuChevronRight, LuFileSpreadsheet, LuMail, LuSearch, LuUserPlus, LuUsers } from 'react-icons/lu';
import LoadingSpinner from '../../components/LoadingSpinner';
import Avatar from '../../components/Avatar';
import Modal from '../../components/Modal';
import SelectDropdown from '../../components/Inputs/SelectDropdown';
import UserAnalyticsView from '../../components/UserAnalyticsView';
import toast from 'react-hot-toast';
import { UserContext } from '../../context/userContext';

const WORKLOAD_STYLE = {
  Light: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400',
  Balanced: 'bg-amber-500/12 text-amber-600 dark:text-amber-400',
  Heavy: 'bg-rose-500/12 text-rose-600 dark:text-rose-400',
};

const ManageUsers = () => {
  const navigate = useNavigate();
  const { user: currentUser, updateUser } = useContext(UserContext);
  const [allUsers, setAllUsers] = useState([]);
  const [roleUpdateId, setRoleUpdateId] = useState(null);
  const [loading, setLoading] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('All');
  const [workloadFilter, setWorkloadFilter] = useState('All');

  const [selectedUser, setSelectedUser] = useState(null);
  const [analyticsData, setAnalyticsData] = useState(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);
  const [analyticsError, setAnalyticsError] = useState('');

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [inviteName, setInviteName] = useState('');
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('member');
  const [inviteSubmitting, setInviteSubmitting] = useState(false);
  const [inviteError, setInviteError] = useState('');

  const handleOpenAnalytics = async (teamMember) => {
    setSelectedUser(teamMember);
    setAnalyticsData(null);
    setAnalyticsError('');
    setAnalyticsLoading(true);

    try {
      const response = await axiosInstance.get(API_PATHS.USERS.GET_USER_ANALYTICS(teamMember._id));
      setAnalyticsData(response.data?.data || null);
    } catch (error) {
      setAnalyticsError(error.response?.data?.message || 'Failed to load member analytics.');
    } finally {
      setAnalyticsLoading(false);
    }
  };

  const handleRoleChange = async (userId, role) => {
    const targetUser = allUsers.find((item) => item._id === userId);
    if (!targetUser || targetUser.role === role) return;

    setRoleUpdateId(userId);

    try {
      const response = await axiosInstance.patch(API_PATHS.USERS.UPDATE_USER_ROLE(userId), { role });
      const updatedUser = response.data?.data;

      setAllUsers((prevUsers) =>
        prevUsers.map((item) => (item._id === updatedUser._id ? { ...item, ...updatedUser } : item))
      );

      if (selectedUser?._id === updatedUser._id) {
        setSelectedUser((prev) => (prev ? { ...prev, role: updatedUser.role } : prev));
      }

      if (updatedUser._id === currentUser?._id || updatedUser._id === currentUser?.id) {
        try {
          const profileRes = await axiosInstance.get(API_PATHS.AUTH.GET_PROFILE);
          updateUser(profileRes.data?.data || profileRes.data);
        } catch {
          // non-blocking
        }
      }

      toast.success(`User role updated to ${role.replace('_', ' ')}.`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to update user role.');
    } finally {
      setRoleUpdateId(null);
    }
  };

  const handleDownloadReport = async () => {
    try {
      const response = await axiosInstance.get(API_PATHS.REPORTS.EXPORT_USERS, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'user_detail.xlsx');
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch {
      toast.error('Failed to download user report. Please try again.');
    }
  };

  const handleStatClick = (user, status) => {
    const params = new URLSearchParams({
      userId: user._id,
      userName: user.name || 'Member',
    });
    if (status && status !== 'All') {
      params.set('status', status);
    }
    navigate(`/admin/tasks?${params.toString()}`);
  };

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allUsers.filter((member) => {
      const matchesQuery =
        !q ||
        member.name?.toLowerCase().includes(q) ||
        member.email?.toLowerCase().includes(q);
      const matchesRole = roleFilter === 'All' || member.role === roleFilter;
      const matchesWorkload =
        workloadFilter === 'All' || (member.workloadLevel || 'Light') === workloadFilter;
      return matchesQuery && matchesRole && matchesWorkload;
    });
  }, [allUsers, searchQuery, roleFilter, workloadFilter]);

  useEffect(() => {
    let active = true;
    axiosInstance
      .get(API_PATHS.USERS.GET_ALL_USERS)
      .then((response) => {
        if (active) setAllUsers(response.data?.data || []);
      })
      .catch((error) => {
        if (active) toast.error(error.response?.data?.message || 'Failed to load users.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const canManageRoles = currentUser?.role === 'super_admin';

  const handleInviteMember = async (e) => {
    e.preventDefault();

    if (!inviteName.trim() || inviteName.trim().length < 2) {
      setInviteError('Please enter a valid full name (at least 2 characters).');
      return;
    }

    if (!inviteEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(inviteEmail.trim())) {
      setInviteError('Please enter a valid email address.');
      return;
    }

    setInviteError('');
    setInviteSubmitting(true);
    try {
      const response = await axiosInstance.post(API_PATHS.USERS.INVITE_USER, {
        name: inviteName.trim(),
        email: inviteEmail.trim(),
        role: canManageRoles ? inviteRole : 'member',
      });

      const { user: invitedUser, emailSent } = response.data?.data || {};
      if (invitedUser) {
        setAllUsers((prev) => {
          const exists = prev.some((item) => item._id === invitedUser._id);
          return exists
            ? prev.map((item) => (item._id === invitedUser._id ? { ...item, ...invitedUser } : item))
            : [invitedUser, ...prev];
        });
      }

      toast.success(
        emailSent
          ? `Invitation sent to ${inviteEmail.trim()}`
          : 'Member created (SMTP is not configured to send email).'
      );
      setShowInviteModal(false);
      setInviteName('');
      setInviteEmail('');
      setInviteRole('member');
    } catch (error) {
      setInviteError(error.response?.data?.message || 'Failed to send invitation.');
    } finally {
      setInviteSubmitting(false);
    }
  };

  return (
    <DashboardLayout activeMenu="Team Members">
      <div className="mt-5 mb-10 animate-slide-down">
        {selectedUser ? (
          <UserAnalyticsView
            onBack={() => {
              setSelectedUser(null);
              setAnalyticsData(null);
              setAnalyticsError('');
            }}
            loading={analyticsLoading}
            error={analyticsError}
            analytics={analyticsData}
            selectedSummary={selectedUser}
            onOpenTasks={handleStatClick}
          />
        ) : (
          <>
            <div className="page-header">
              <div className="flex items-center justify-between gap-3 w-full">
                <div>
                  <p className="soft-label">People</p>
                  <h2 className="page-title mt-2">Team Members</h2>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      setInviteError('');
                      setInviteRole('member');
                      setShowInviteModal(true);
                    }}
                    className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-primary text-white text-xs font-semibold shadow-sm hover:bg-primary/90 transition cursor-pointer"
                  >
                    <LuUserPlus className="w-4 h-4" />
                    <span>Invite Member</span>
                  </button>

                  <button className="download-btn" onClick={handleDownloadReport}>
                    <LuFileSpreadsheet className="text-lg" />
                    <span className="hidden sm:inline">Download </span>Report
                  </button>
                </div>
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            {!loading && allUsers.length > 0 && (
              <div
                className="mt-4 rounded-2xl border p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                style={{ background: 'var(--surface-1)', borderColor: 'var(--border-soft)' }}
              >
                <div className="relative flex-1 max-w-sm">
                  <LuSearch className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search by name or email..."
                    className="form-input mt-0 py-2 text-xs"
                    style={{ paddingLeft: '2.5rem' }}
                  />
                </div>

            <div className="flex flex-wrap items-center gap-2">
              <SelectDropdown
                variant="compact"
                ariaLabel="Filter by role"
                value={roleFilter}
                onChange={setRoleFilter}
                options={[
                  { value: 'All', label: `All Roles (${allUsers.length})` },
                  { value: 'admin', label: 'Admin' },
                  { value: 'member', label: 'Member' },
                ]}
              />

              <SelectDropdown
                variant="compact"
                align="right"
                ariaLabel="Filter by workload"
                value={workloadFilter}
                onChange={setWorkloadFilter}
                options={[
                  { value: 'All', label: 'All Workloads' },
                  { value: 'Heavy', label: 'Heavy Load' },
                  { value: 'Balanced', label: 'Balanced Load' },
                  { value: 'Light', label: 'Light Load' },
                ]}
              />
            </div>
          </div>
        )}

        {loading ? (
          <LoadingSpinner className="py-24" />
        ) : allUsers.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mb-4"
              style={{ background: 'rgba(40, 80, 217, 0.08)' }}
            >
              <LuUsers className="text-2xl text-primary" />
            </div>
            <h3 className="text-base font-semibold text-slate-700 dark:text-slate-200">No team members yet</h3>
            <p className="text-sm text-slate-400 mt-1">Members will appear here once they sign up.</p>
          </div>
        ) : filteredUsers.length === 0 ? (
          <div
            className="mt-4 rounded-2xl border py-12 text-center"
            style={{ background: 'var(--surface-1)', borderColor: 'var(--border-soft)' }}
          >
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              No members match your current filters
            </p>
            <p className="text-xs text-slate-400 mt-1">Try clearing the search or workload filter.</p>
          </div>
        ) : (
          <div
            className="mt-4 rounded-2xl border overflow-visible"
            style={{ background: 'var(--surface-1)', borderColor: 'var(--border-soft)' }}
          >
            <div className="overflow-x-auto md:overflow-visible">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr
                    className="border-b text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-500 dark:text-slate-400"
                    style={{ background: 'var(--surface-2)', borderColor: 'var(--border-soft)' }}
                  >
                    <th className="py-3.5 px-4">Member</th>
                    <th className="py-3.5 px-4">Role</th>
                    <th className="py-3.5 px-4">Projects</th>
                    <th className="py-3.5 px-4">Workload</th>
                    <th className="py-3.5 px-4">Task Breakdown</th>
                    <th className="py-3.5 px-4 w-10" aria-hidden="true" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/70 dark:divide-slate-800/80">
                  {filteredUsers.map((member) => {
                    const workload = member.workloadLevel || 'Light';
                    const isSelected = selectedUser?._id === member._id;

                    return (
                      <tr
                        key={member._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => handleOpenAnalytics(member)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleOpenAnalytics(member);
                          }
                        }}
                        className={`group cursor-pointer transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/40 ${
                          isSelected ? 'bg-primary/5 dark:bg-primary/10' : ''
                        }`}
                      >
                        {/* Member */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-3 min-w-[200px]">
                            <Avatar
                              src={member.profilePicture}
                              name={member.name}
                              className="w-9 h-9 rounded-full object-cover shrink-0 border border-slate-200 dark:border-slate-700"
                              fallbackClassName="w-9 h-9 rounded-full flex items-center justify-center text-xs font-semibold bg-primary/15 text-primary shrink-0"
                            />
                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-semibold text-slate-900 dark:text-white truncate group-hover:text-primary transition-colors">
                                  {member.name}
                                </p>
                                {member.inviteStatus === 'pending' && (
                                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/12 px-2 py-0.5 text-[10px] font-semibold text-amber-600 dark:text-amber-400 shrink-0">
                                    <LuMail className="w-3 h-3" />
                                    Pending Invite
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                                {member.email}
                              </p>
                            </div>
                          </div>
                        </td>

                        {/* Role */}
                        <td className="py-3.5 px-4">
                          {canManageRoles ? (
                            <SelectDropdown
                              variant="compact"
                              stopPropagation
                              disabled={roleUpdateId === member._id}
                              ariaLabel={`Change role for ${member.name}`}
                              value={member.role}
                              onChange={(newRole) => handleRoleChange(member._id, newRole)}
                              options={[
                                { value: 'member', label: 'Member' },
                                { value: 'admin', label: 'Admin' },
                              ]}
                              buttonClassName="min-w-[104px]"
                              menuClassName="min-w-[120px]"
                            />
                          ) : (
                            <span className="inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium bg-primary/12 text-primary capitalize">
                              {member.role?.replace('_', ' ')}
                            </span>
                          )}
                        </td>

                        {/* Projects */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                            {(member.projects || []).length > 0 ? (
                              member.projects.map((proj) => (
                                <span
                                  key={proj._id}
                                  className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary"
                                >
                                  {proj.name}
                                </span>
                              ))
                            ) : (
                              <span className="text-xs text-slate-400">—</span>
                            )}
                          </div>
                        </td>

                        {/* Workload */}
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                WORKLOAD_STYLE[workload] || WORKLOAD_STYLE.Light
                              }`}
                            >
                              <span className="w-1.5 h-1.5 rounded-full bg-current" />
                              {workload}
                            </span>
                            {member.overdueTasks > 0 && (
                              <span className="text-[11px] font-medium tabular-nums text-rose-500 dark:text-rose-400">
                                {member.overdueTasks} overdue
                              </span>
                            )}
                          </div>
                        </td>

                        {/* Task Breakdown */}
                        <td className="py-3.5 px-4">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-[230px]">
                            {[
                              { label: 'Pending', count: member.pendingTasks || 0, cls: 'bg-amber-500/12 text-amber-600 dark:text-amber-400' },
                              { label: 'In Progress', short: 'Active', count: member.inProgressTasks || 0, cls: 'bg-sky-500/12 text-sky-600 dark:text-sky-400' },
                              { label: 'Blocked', count: member.blockedTasks || 0, cls: 'bg-rose-500/12 text-rose-600 dark:text-rose-400' },
                              { label: 'Completed', short: 'Done', count: member.completedTasks || 0, cls: 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-400' },
                            ].map((stat) => (
                              <button
                                key={stat.label}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleStatClick(member, stat.label);
                                }}
                                onKeyDown={(e) => e.stopPropagation()}
                                title={`Filter ${stat.label} tasks for ${member.name}`}
                                className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-medium tabular-nums hover:ring-1 hover:ring-current/40 transition cursor-pointer ${stat.cls}`}
                              >
                                <span className="font-semibold">{stat.count}</span>
                                <span>{stat.short || stat.label}</span>
                              </button>
                            ))}
                          </div>
                        </td>

                        {/* Row affordance chevron */}
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <LuChevronRight className="w-4 h-4 text-slate-400 group-hover:text-primary group-hover:translate-x-0.5 transition-all inline-block" />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
          </>
        )}
      </div>

      <Modal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invite Team Member"
      >
        <form onSubmit={handleInviteMember} className="space-y-4">
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-5">
            An encrypted, single-use invitation link (valid for 24 hours) will be emailed so the member can activate their account and set a password.
          </p>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Full Name
            </label>
            <input
              type="text"
              value={inviteName}
              onChange={(e) => setInviteName(e.target.value)}
              placeholder="e.g. Priya Sharma"
              className="form-input mt-0"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email Address
            </label>
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="priya@company.com"
              className="form-input mt-0"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Workspace Role
            </label>
            {canManageRoles ? (
              <SelectDropdown
                variant="form"
                ariaLabel="Select workspace role"
                value={inviteRole}
                onChange={setInviteRole}
                options={[
                  { value: 'member', label: 'Member' },
                  { value: 'admin', label: 'Admin' },
                ]}
              />
            ) : (
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs font-medium text-slate-600 dark:text-slate-300"
                style={{ background: 'var(--surface-2)', borderColor: 'var(--border-soft)' }}
              >
                Member (Admins can invite Members; Super Admins can invite Admins)
              </div>
            )}
          </div>

          {inviteError && (
            <div className="rounded-2xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-400">
              {inviteError}
            </div>
          )}

          <div className="flex gap-3 pt-1">
            <button
              type="submit"
              disabled={inviteSubmitting}
              className="btn-primary flex-1 disabled:opacity-50"
            >
              {inviteSubmitting ? 'Sending Invite...' : 'Send Invitation'}
            </button>
            <button
              type="button"
              onClick={() => setShowInviteModal(false)}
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

export default ManageUsers;

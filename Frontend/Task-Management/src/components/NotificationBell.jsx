import React, { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import moment from "moment";
import toast from "react-hot-toast";
import {
  LuBell,
  LuCheckCheck,
  LuClipboardCheck,
  LuClock,
  LuShieldAlert,
  LuTrash2,
  LuX,
} from "react-icons/lu";
import axiosInstance from "../utils/axiosInstance";
import { API_PATHS, BASE_URL } from "../utils/apiPaths";

const getNotificationMeta = (type) => {
  switch (type) {
    case "blocker_flagged":
      return {
        icon: LuShieldAlert,
        iconClass: "bg-rose-100/85 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400",
      };
    case "blocker_resolved":
      return {
        icon: LuCheckCheck,
        iconClass: "bg-emerald-100/85 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
      };
    case "due_soon":
      return {
        icon: LuClock,
        iconClass: "bg-amber-100/85 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
      };
    default:
      return {
        icon: LuClipboardCheck,
        iconClass: "bg-sky-100/85 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400",
      };
  }
};

const NotificationBell = () => {
  const navigate = useNavigate();

  const [isOpen, setIsOpen] = useState(false);
  const [filterTab, setFilterTab] = useState("all");
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetchNotifications = async (showLoader = false) => {
    if (showLoader) setLoading(true);
    try {
      const response = await axiosInstance.get(API_PATHS.NOTIFICATIONS.GET_ALL, {
        params: { limit: 30 },
      });
      const data = response.data?.data || {};
      setNotifications(data.notifications || []);
      setUnreadCount(data.unreadCount || 0);
    } catch {
      // Non-blocking background poll
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    axiosInstance
      .get(API_PATHS.NOTIFICATIONS.GET_ALL, { params: { limit: 30 } })
      .then((response) => {
        if (!isMounted) return;
        const data = response.data?.data || {};
        setNotifications(data.notifications || []);
        setUnreadCount(data.unreadCount || 0);
      })
      .catch(() => {
        // Non-blocking initial load
      });

    const eventSource = new EventSource(`${BASE_URL}${API_PATHS.NOTIFICATIONS.STREAM}`, {
      withCredentials: true,
    });

    const handleNewNotification = (event) => {
      if (!isMounted) return;
      try {
        const parsed = JSON.parse(event.data || "{}");
        const incoming = parsed.notification;
        if (!incoming?._id) return;

        setNotifications((prev) => {
          if (prev.some((item) => item._id === incoming._id)) {
            return prev;
          }
          return [incoming, ...prev].slice(0, 30);
        });

        if (!incoming.isRead) {
          setUnreadCount((prev) => prev + 1);
        }
      } catch {
        // Ignore malformed SSE payload
      }
    };

    const handleSyncNotifications = () => {
      if (!isMounted) return;
      axiosInstance
        .get(API_PATHS.NOTIFICATIONS.GET_ALL, { params: { limit: 30 } })
        .then((response) => {
          if (!isMounted) return;
          const data = response.data?.data || {};
          setNotifications(data.notifications || []);
          setUnreadCount(data.unreadCount || 0);
        })
        .catch(() => {});
    };

    eventSource.addEventListener("notifications:new", handleNewNotification);
    eventSource.addEventListener("notifications:sync", handleSyncNotifications);

    return () => {
      isMounted = false;
      eventSource.removeEventListener("notifications:new", handleNewNotification);
      eventSource.removeEventListener("notifications:sync", handleSyncNotifications);
      eventSource.close();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const openDrawer = () => {
    setIsOpen(true);
    fetchNotifications(notifications.length === 0);
  };

  const handleNotificationClick = async (item) => {
    if (!item.isRead) {
      setNotifications((prev) =>
        prev.map((n) => (n._id === item._id ? { ...n, isRead: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
      try {
        await axiosInstance.patch(API_PATHS.NOTIFICATIONS.MARK_READ(item._id));
      } catch {
        // Non-blocking
      }
    }

    setIsOpen(false);
    if (item.task?._id) {
      navigate(`/user/task-details/${item.task._id}`);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await axiosInstance.patch(API_PATHS.NOTIFICATIONS.MARK_ALL_READ);
      setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch {
      toast.error("Failed to mark notifications as read.");
    }
  };

  const handleDelete = async (e, item) => {
    e.stopPropagation();
    try {
      await axiosInstance.delete(API_PATHS.NOTIFICATIONS.DELETE(item._id));
      setNotifications((prev) => prev.filter((n) => n._id !== item._id));
      if (!item.isRead) {
        setUnreadCount((prev) => Math.max(0, prev - 1));
      }
    } catch {
      toast.error("Failed to delete notification.");
    }
  };

  const visibleNotifications = useMemo(() => {
    if (filterTab === "unread") {
      return notifications.filter((n) => !n.isRead);
    }
    return notifications;
  }, [notifications, filterTab]);

  return (
    <>
      <button
        type="button"
        onClick={openDrawer}
        className="relative inline-flex items-center justify-center w-[42px] h-[42px] rounded-full border transition-all duration-200 cursor-pointer text-slate-600 dark:text-slate-300 hover:text-primary dark:hover:text-blue-400"
        style={{
          background: "var(--surface-1)",
          borderColor: isOpen ? "var(--primary)" : "var(--border-soft)",
        }}
        aria-label="Notifications"
        aria-expanded={isOpen}
      >
        <LuBell className="text-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center shadow-sm tabular-nums">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {createPortal(
        <>
          {/* Backdrop */}
          <div
            className={`fixed inset-0 z-[110] bg-slate-950/40 backdrop-blur-[2px] transition-opacity duration-300 ${isOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
              }`}
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

          {/* Right Slide-Over Sidebar */}
          <aside
            className={`fixed top-0 right-0 bottom-0 z-[120] w-full max-w-[400px] border-l flex flex-col shadow-2xl transition-transform duration-300 ease-out ${isOpen ? "translate-x-0" : "translate-x-full"
              }`}
            style={{
              background: "var(--modal-bg)",
              borderColor: "var(--border-soft)",
              backdropFilter: "blur(20px)",
            }}
            aria-label="Notifications Sidebar"
            aria-hidden={!isOpen}
          >
            {/* Header */}
            <div className="px-5 py-4 border-b soft-divider shrink-0">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-primary/10 text-primary flex items-center justify-center">
                    <LuBell className="text-base" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Notifications
                      </h3>
                      {unreadCount > 0 && (
                        <span className="rounded-full bg-primary/12 text-primary px-2 py-0.5 text-[10px] font-semibold tabular-nums">
                          {unreadCount} unread
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                  aria-label="Close notifications"
                >
                  <LuX className="text-lg" />
                </button>
              </div>

              {/* Filter Tabs + Mark All Read */}
              <div className="flex items-center justify-between gap-2 mt-3.5">
                <div
                  className="inline-flex rounded-full border p-0.5"
                  style={{ background: "var(--surface-2)", borderColor: "var(--border-soft)" }}
                >
                  {[
                    { id: "all", label: "All" },
                    { id: "unread", label: "Unread" },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterTab(tab.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors cursor-pointer ${filterTab === tab.id
                          ? "bg-primary text-white"
                          : "text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                        }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={handleMarkAllRead}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline cursor-pointer"
                  >
                    <LuCheckCheck className="text-sm" />
                    Mark all read
                  </button>
                )}
              </div>
            </div>

            {/* Notification List */}
            <div className="flex-1 overflow-y-auto custom-scrollbar divide-y" style={{ borderColor: "var(--border-soft)" }}>
              {loading ? (
                <p className="py-12 text-center text-xs text-slate-400">Loading notifications...</p>
              ) : visibleNotifications.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="w-12 h-12 rounded-2xl bg-primary/10 text-primary flex items-center justify-center mb-3">
                    <LuBell className="text-xl" />
                  </div>
                  <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                    {filterTab === "unread" ? "No unread notifications" : "You're all caught up"}
                  </p>
                  <p className="text-xs text-slate-400 mt-1 leading-5">
                    Task assignments, blocker alerts, and 24h due reminders will appear here.
                  </p>
                </div>
              ) : (
                visibleNotifications.map((item) => {
                  const meta = getNotificationMeta(item.type);
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item._id}
                      onClick={() => handleNotificationClick(item)}
                      className={`group flex items-start gap-3 px-5 py-4 cursor-pointer transition-colors ${!item.isRead
                          ? "bg-primary/[0.04] dark:bg-blue-500/[0.07] hover:bg-primary/[0.08]"
                          : "hover:bg-slate-100/60 dark:hover:bg-slate-800/50"
                        }`}
                      style={{ borderColor: "var(--border-soft)" }}
                    >
                      <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${meta.iconClass}`}>
                        <Icon className="text-base" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {item.title}
                          </p>
                          {!item.isRead && (
                            <span className="w-2 h-2 rounded-full bg-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-5">
                          {item.message}
                        </p>
                        <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1.5 tabular-nums">
                          {item.createdAt ? moment(item.createdAt).fromNow() : ""}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={(e) => handleDelete(e, item)}
                        className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1.5 rounded-full text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition-all cursor-pointer shrink-0"
                        aria-label="Delete notification"
                      >
                        <LuTrash2 className="text-xs" />
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </aside>
        </>,
        document.body
      )}
    </>
  );
};

export default NotificationBell;

import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Bell, Menu } from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { logoutUser } from "../../features/auth/authSlice";
import {
  deleteAllNotifications,
  deleteNotification,
  fetchNotifications,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../../slices/notificationSlice";
import { resolveMediaUrl } from "../../utils/mediaUrl";
import { getDashboardHomeByUser, getEffectiveRole, isApprovedUser, isSuperAdminUser } from "../../utils/dashboardPath";

const ROLE_LABELS = {
  superadmin: "Super Admin",
  owner: "Owner",
  freelancer: "Freelancer",
  client: "Client",
};

const toRelativeTime = (isoValue) => {
  const parsed = new Date(String(isoValue ?? ""));
  if (Number.isNaN(parsed.getTime())) {
    return "";
  }

  const diffMs = Date.now() - parsed.getTime();
  const diffMinutes = Math.max(1, Math.floor(diffMs / (1000 * 60)));

  if (diffMinutes < 60) {
    return `${diffMinutes}m ago`;
  }

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) {
    return `${diffHours}h ago`;
  }

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) {
    return `${diffDays}d ago`;
  }

  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
};

const getDesktopNavLinkClass = ({ isActive }) =>
  `py-5 transition-colors ${
    isActive
      ? "text-primary-brand border-b-2 border-primary-brand"
      : "text-slate-600 hover:text-primary-brand"
  }`;

export default function Header() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { token, isAuthenticated, user } = useSelector((state) => state.auth);
  const {
    notifications = [],
    unreadCount = 0,
    loading: notificationsLoading,
    markingAll,
    markingId,
    deletingAll,
    deletingId,
  } = useSelector((state) => state.notification);

  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
  const [isNotificationMenuOpen, setIsNotificationMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const notificationMenuRef = useRef(null);

  const isLoggedIn = Boolean(token || isAuthenticated);
  const isSuperAdmin = isSuperAdminUser(user);
  const effectiveRole = getEffectiveRole(user);
  const dashboardPath = !isLoggedIn
    ? "/login"
    : !user?.email_verified_at
      ? "/verify-email"
      : !user?.role && !isSuperAdmin
        ? "/choice-role"
        : !isApprovedUser(user)
          ? "/pending-approval"
        : getDashboardHomeByUser(user);
  const jobBoardPath = "/offer";
  const displayName = user?.name?.trim() || "My Profile";
  const roleLabel = ROLE_LABELS[effectiveRole] || "Member";
  const avatarUrl = resolveMediaUrl(user?.avatar || "", "");
  const profileInitial = displayName.charAt(0).toUpperCase();

  useEffect(() => {
    if (!isLoggedIn) {
      return undefined;
    }

    dispatch(fetchNotifications({ skipToast: true }));
    const intervalId = setInterval(() => {
      dispatch(fetchNotifications({ skipToast: true }));
    }, 30000);

    return () => {
      clearInterval(intervalId);
    };
  }, [dispatch, isLoggedIn]);

  useEffect(() => {
    if (!isProfileMenuOpen && !isNotificationMenuOpen) {
      return undefined;
    }

    const handleClickOutside = (event) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setIsProfileMenuOpen(false);
      }

      if (notificationMenuRef.current && !notificationMenuRef.current.contains(event.target)) {
        setIsNotificationMenuOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setIsProfileMenuOpen(false);
        setIsNotificationMenuOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isNotificationMenuOpen, isProfileMenuOpen]);

  const handleGoToDashboard = () => {
    setIsProfileMenuOpen(false);
    navigate(dashboardPath);
  };

  const handleLogout = async () => {
    try {
      await dispatch(logoutUser()).unwrap();
    } catch {
      // Keep logout resilient even if API fails.
    } finally {
      setIsProfileMenuOpen(false);
      setIsNotificationMenuOpen(false);
      navigate("/login");
    }
  };

  const handleNotificationMenuToggle = () => {
    if (!isLoggedIn) {
      navigate("/login");
      return;
    }

    setIsProfileMenuOpen(false);
    setIsNotificationMenuOpen((open) => {
      const next = !open;
      if (next) {
        dispatch(fetchNotifications({ skipToast: true }));
      }
      return next;
    });
  };

  const handleNotificationClick = async (notification) => {
    const notificationId = String(notification?.id ?? "");
    if (!notificationId) return;

    if (!notification?.read_at) {
      await dispatch(markNotificationAsRead(notificationId));
    }

    setIsNotificationMenuOpen(false);

    const targetPath = notification?.action_url || notification?.data?.action_url;
    if (targetPath) {
      navigate(targetPath);
    }
  };

  const handleMarkAllAsRead = async () => {
    if (!isLoggedIn || Number(unreadCount) <= 0) {
      return;
    }

    await dispatch(markAllNotificationsAsRead());
  };

  const handleDeleteNotification = async (event, notificationId) => {
    event.stopPropagation();
    event.preventDefault();

    if (!notificationId) return;
    await dispatch(deleteNotification(notificationId));
  };

  const handleDeleteAllNotifications = async () => {
    if (!isLoggedIn || notifications.length === 0) {
      return;
    }

    await dispatch(deleteAllNotifications());
  };

  return (
    <header className="sticky top-0 w-full z-50 bg-white/80 backdrop-blur-md border-b border-slate-100">
      <div className="flex items-center justify-between px-5 h-16 max-w-7xl mx-auto">
        <div className="text-xl font-display font-black tracking-tight text-slate-900 cursor-pointer" onClick={() => navigate("/")}>
          TrimTime
        </div>

        <nav className="hidden md:flex items-center gap-8 font-display text-sm font-medium">
          <NavLink to="/" end className={getDesktopNavLinkClass}>
            Home
          </NavLink>
          <NavLink to="/Find" className={getDesktopNavLinkClass}>
            Find Barbers
          </NavLink>
          <NavLink to={jobBoardPath} className={getDesktopNavLinkClass}>
            Job Board
          </NavLink>
        </nav>

        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-3">
            {isLoggedIn && (
              <div className="relative" ref={notificationMenuRef}>
                <button
                  type="button"
                  onClick={handleNotificationMenuToggle}
                  className="relative p-2 text-slate-600 hover:text-primary-brand transition-colors"
                  aria-label="Open notifications"
                  aria-expanded={isNotificationMenuOpen}
                >
                  <Bell size={20} />
                  {Number(unreadCount) > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-4 h-4 px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">
                      {Number(unreadCount) > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {isNotificationMenuOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-[340px] max-h-[420px] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl z-50">
                    <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                      <div>
                        <p className="text-sm font-bold text-slate-800">Notifications</p>
                        <p className="text-[11px] text-slate-500">{unreadCount} unread</p>
                      </div>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          disabled={markingAll || Number(unreadCount) <= 0}
                          onClick={handleMarkAllAsRead}
                          className="text-[11px] font-bold text-primary-brand disabled:text-slate-300"
                        >
                          Mark all read
                        </button>
                        <button
                          type="button"
                          disabled={deletingAll || notifications.length === 0}
                          onClick={handleDeleteAllNotifications}
                          className="text-[11px] font-bold text-rose-600 disabled:text-slate-300"
                        >
                          Delete all
                        </button>
                      </div>
                    </div>

                    <div className="max-h-[340px] overflow-y-auto">
                      {notificationsLoading && notifications.length === 0 ? (
                        <div className="px-4 py-6 text-sm text-slate-500">Loading notifications...</div>
                      ) : notifications.length === 0 ? (
                        <div className="px-4 py-6 text-sm text-slate-500">No notifications yet.</div>
                      ) : (
                        <div className="divide-y divide-slate-100">
                          {notifications.map((notification) => {
                            const id = String(notification?.id ?? "");
                            const title = String(notification?.title ?? "Notification");
                            const message = String(notification?.message ?? "");
                            const isRead = Boolean(notification?.read_at);
                            const isMarkingCurrent = String(markingId ?? "") === id;
                            const isDeletingCurrent = String(deletingId ?? "") === id;

                            return (
                              <div
                                key={id || `${title}-${notification?.created_at ?? "time"}`}
                                className={`w-full px-4 py-3 text-left transition-colors ${
                                  isRead ? "bg-white hover:bg-slate-50" : "bg-blue-50/60 hover:bg-blue-50"
                                } ${isMarkingCurrent || isDeletingCurrent ? "opacity-60" : ""}`}
                              >
                                <div className="flex items-start gap-2">
                                  <button
                                    type="button"
                                    onClick={() => handleNotificationClick(notification)}
                                    disabled={isMarkingCurrent || isDeletingCurrent}
                                    className="flex-1 text-left"
                                  >
                                    <div className="flex items-start justify-between gap-2">
                                      <p className={`text-sm font-semibold ${isRead ? "text-slate-700" : "text-slate-900"}`}>{title}</p>
                                      <span className="text-[11px] text-slate-400 whitespace-nowrap">
                                        {toRelativeTime(notification?.created_at)}
                                      </span>
                                    </div>
                                    <p className="mt-1 text-xs text-slate-500 leading-relaxed">{message}</p>
                                    {!isRead && (
                                      <span className="inline-flex mt-2 items-center rounded-full bg-blue-100 text-blue-700 px-2 py-0.5 text-[10px] font-bold">
                                        New
                                      </span>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(event) => handleDeleteNotification(event, id)}
                                    disabled={isMarkingCurrent || isDeletingCurrent}
                                    className="shrink-0 text-[11px] font-bold text-rose-600 hover:text-rose-700 px-2 py-1 rounded-md hover:bg-rose-50 disabled:opacity-40 disabled:cursor-not-allowed"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            {isLoggedIn && (
              <div className="relative" ref={profileMenuRef}>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full border border-slate-200 bg-white px-2.5 py-1.5 hover:border-primary-brand transition-colors"
                  aria-label="Open profile menu"
                  aria-expanded={isProfileMenuOpen}
                  onClick={() => {
                    setIsNotificationMenuOpen(false);
                    setIsProfileMenuOpen((open) => !open);
                  }}
                >
                  <div className="w-8 h-8 rounded-full bg-primary-brand/10 text-primary-brand flex items-center justify-center overflow-hidden">
                    {avatarUrl ? (
                      <img
                        src={avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <span className="text-sm font-bold">{profileInitial}</span>
                    )}
                  </div>
                  <div className="leading-tight">
                    <p className="text-xs font-semibold text-slate-800 max-w-[110px] truncate">{displayName}</p>
                    <p className="text-[11px] text-slate-500">{roleLabel}</p>
                  </div>
                </button>

                {isProfileMenuOpen && (
                  <div className="absolute right-0 top-[calc(100%+8px)] w-44 rounded-xl border border-slate-200 bg-white shadow-lg p-1.5 z-50">
                    <button
                      type="button"
                      onClick={handleGoToDashboard}
                      className="w-full text-left px-3 py-2 text-sm font-medium text-slate-700 rounded-lg hover:bg-slate-50"
                    >
                      Dashboard
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full text-left px-3 py-2 text-sm font-medium text-rose-600 rounded-lg hover:bg-rose-50"
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {!isLoggedIn && (
            <>
              <Link
                className="hidden sm:inline-flex items-center justify-center border border-slate-200 hover:border-primary-brand text-slate-700 hover:text-primary-brand px-5 py-2.5 rounded-full font-semibold text-sm transition-all"
                to="/login"
              >
                Login
              </Link>
              <motion.div whileTap={{ scale: 0.95 }}>
                <Link
                  className="inline-flex items-center justify-center bg-primary-brand hover:bg-primary-hover text-white px-6 py-2.5 rounded-full font-semibold text-sm transition-all"
                  to="/register"
                >
                  Register
                </Link>
              </motion.div>
            </>
          )}
          <button className="md:hidden p-2 text-slate-600">
            <Menu size={24} />
          </button>
        </div>
      </div>
    </header>
  );
}

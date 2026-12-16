import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { BellIcon, CheckCheckIcon, MessageCircleIcon, PackageCheckIcon, PackageIcon, PackageXIcon } from "lucide-react";
import { LABELS } from "../constants/labels";
import { formatShortTimestamp } from "../lib/format";
import { useMarkAllNotificationsRead, useMarkNotificationRead, useNotifications } from "../hooks/useNotifications";
import { useAuthStore } from "../store/useAuthStore";

const ICONS = {
  order_placed: PackageIcon,
  order_accepted: PackageCheckIcon,
  order_rejected: PackageXIcon,
  new_message: MessageCircleIcon,
  contact_message: MessageCircleIcon,
};

// Where a notification takes the user when clicked.
const targetFor = (notification, isAdmin) => {
  if (notification.type === "new_message") {
    return notification.order_id && !isAdmin ? `/messages?order=${notification.order_id}` : "/messages";
  }
  return "/track-order";
};

function NotificationBell() {
  const user = useAuthStore((s) => s.user);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const { data, refetch } = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  if (!user) return null;

  const notifications = data?.notifications || [];
  const unreadCount = data?.unreadCount || 0;

  const toggle = () => {
    if (!open) refetch();
    setOpen((value) => !value);
  };

  const handleClick = (notification) => {
    if (!notification.read_at) markRead.mutate(notification.id);
    setOpen(false);
    navigate(targetFor(notification, user.role === "admin"));
  };

  return (
    <div className="relative">
      <button
        type="button"
        className="btn btn-ghost btn-circle"
        onClick={toggle}
        aria-label={`${LABELS.notifications}${unreadCount ? ` (${unreadCount})` : ""}`}
        aria-expanded={open}
      >
        <div className="indicator">
          <BellIcon className="size-5" />
          {unreadCount > 0 && (
            <span className="badge badge-error badge-xs indicator-item">{unreadCount > 9 ? "9+" : unreadCount}</span>
          )}
        </div>
      </button>

      {open && (
        <>
          <button type="button" className="fixed inset-0 z-40 cursor-default" aria-label={LABELS.close} onClick={() => setOpen(false)} />
          <div className="fixed sm:absolute left-2 right-2 sm:left-auto sm:right-0 top-16 sm:top-full z-50 sm:mt-2 sm:w-80 bg-base-100 rounded-box shadow-xl border border-base-300 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-base-300 bg-base-200">
              <span className="font-semibold text-sm">{LABELS.notifications}</span>
              {unreadCount > 0 && (
                <button type="button" className="btn btn-xs btn-ghost gap-1" onClick={() => markAllRead.mutate()}>
                  <CheckCheckIcon className="size-3" />
                  {LABELS.markAllRead}
                </button>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <li className="px-4 py-8 text-center text-sm text-base-content/60">{LABELS.noNotifications}</li>
              ) : (
                notifications.map((notification) => {
                  const Icon = ICONS[notification.type] || BellIcon;
                  const unread = !notification.read_at;
                  return (
                    <li key={notification.id}>
                      <button
                        type="button"
                        className={`w-full text-left px-4 py-3 flex gap-3 hover:bg-base-200 transition-colors border-b border-base-300/50 ${unread ? "bg-primary/5" : ""}`}
                        onClick={() => handleClick(notification)}
                      >
                        <Icon className={`size-5 shrink-0 mt-0.5 ${unread ? "text-primary" : "text-base-content/40"}`} />
                        <span className="min-w-0 flex-1">
                          <span className={`block text-sm ${unread ? "font-semibold" : "font-medium"}`}>{notification.title}</span>
                          {notification.body && (
                            <span className="block text-xs text-base-content/70 mt-0.5 line-clamp-2">{notification.body}</span>
                          )}
                          <span className="block text-[10px] text-base-content/50 mt-1">{formatShortTimestamp(notification.created_at)}</span>
                        </span>
                        {unread && <span className="size-2 rounded-full bg-primary shrink-0 mt-2" aria-hidden="true" />}
                      </button>
                    </li>
                  );
                })
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  );
}

export default NotificationBell;

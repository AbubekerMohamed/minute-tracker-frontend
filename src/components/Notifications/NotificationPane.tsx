import React from "react";
import { useNavigate } from "react-router-dom";
import { X, Bell, ArrowRight } from "lucide-react";
import { useNotifications } from "../../hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";
import { useTranslation } from "react-i18next";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  userId: string;
};

export const NotificationPane: React.FC<Props> = ({
  isOpen,
  onClose,
  userId,
}) => {
  const { unreadNotifications, loading, markNotificationAsRead } =
    useNotifications(userId);
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleNotificationClick = (id: string) => {
    markNotificationAsRead(id);
  };

  return (
    <div
      className={`fixed inset-0 z-50 ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black/40 dark:bg-black/60 transition-opacity duration-300 ${
          isOpen ? "opacity-100" : "opacity-0"
        }`}
        onClick={onClose}
      />

      {/* Panel */}
      <aside
        className={`absolute right-0 top-0 h-full w-full sm:w-[400px] flex flex-col
          bg-[var(--form-bg)] dark:bg-slate-900
          border-l border-gray-200 dark:border-slate-700
          shadow-2xl transform transition-transform duration-300 ease-in-out
          ${isOpen ? "translate-x-0" : "translate-x-full"}`}
        role="dialog"
        aria-label="Notifications"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200 dark:border-slate-700 bg-[var(--sheet-bg)] dark:bg-slate-800 shrink-0">
          <div className="flex items-center gap-2">
            <Bell className="h-4 w-4 text-teal-600" />
            <h3 className="text-[13px] font-bold text-slate-800 dark:text-slate-100 uppercase tracking-tight">
              {t("Notifications")}
            </h3>
            {unreadNotifications.length > 0 && (
              <span className="inline-flex items-center justify-center h-5 min-w-[20px] px-1.5 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                {unreadNotifications.length}
              </span>
            )}
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md text-slate-500 hover:bg-teal-50 dark:hover:bg-teal-900/30 hover:text-teal-700 dark:hover:text-teal-400 transition-colors"
            aria-label="Close notifications"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {loading ? (
            <div className="flex flex-col items-center justify-center h-40 gap-3">
              <div className="animate-spin rounded-full h-7 w-7 border-b-2 border-teal-600" />
              <p className="text-sm text-slate-400">{t("Loading...")}</p>
            </div>
          ) : unreadNotifications.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-40 gap-2 text-center">
              <Bell className="h-8 w-8 text-slate-300 dark:text-slate-600" />
              <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                {t("You're all caught up")}
              </p>
              <p className="text-xs text-slate-400 dark:text-slate-500">
                {t("No new notifications")}
              </p>
            </div>
          ) : (
            unreadNotifications.map((n) => (
              <div
                key={n.id}
                className="group relative flex flex-col gap-1 p-3 rounded-lg
                  bg-[var(--sheet-bg)] dark:bg-slate-800
                  border border-gray-100 dark:border-slate-700
                  hover:border-teal-200 dark:hover:border-teal-700
                  hover:shadow-sm cursor-pointer transition-all duration-150"
                onClick={() => handleNotificationClick(n.id)}
              >
                {/* Unread indicator dot */}
                <span className="absolute left-3 top-3.5 h-1.5 w-1.5 rounded-full bg-teal-500 shrink-0" />

                <div className="pl-4 flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[12px] font-semibold text-slate-800 dark:text-slate-100 leading-snug truncate">
                      {n.title}
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-2">
                      {n.message}
                    </p>
                  </div>
                  <span className="shrink-0 text-[10px] text-slate-400 dark:text-slate-500 whitespace-nowrap mt-0.5">
                    {formatDistanceToNow(new Date(n.createdAt))} ago
                  </span>
                </div>

                {n.actionItemId && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClose();
                      navigate(`/tasks/${n.actionItemId}`);
                    }}
                    className="pl-4 flex items-center gap-1 text-[11px] text-teal-600 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300 font-medium w-fit"
                  >
                    {t("View task")}
                    <ArrowRight className="h-3 w-3" />
                  </button>
                )}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        {unreadNotifications.length > 0 && (
          <div className="shrink-0 px-4 py-3 border-t border-gray-200 dark:border-slate-700 bg-[var(--sheet-bg)] dark:bg-slate-800">
            <button
              onClick={() => {
                unreadNotifications.forEach((n) =>
                  markNotificationAsRead(n.id),
                );
              }}
              className="w-full text-[12px] font-semibold text-teal-600 hover:text-teal-800 dark:text-teal-400 dark:hover:text-teal-300 transition-colors py-1"
            >
              {t("Mark all as read")}
            </button>
          </div>
        )}
      </aside>
    </div>
  );
};

export default NotificationPane;

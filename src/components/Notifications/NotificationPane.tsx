import React from "react";
import { useNavigate } from "react-router-dom";
import { X } from "lucide-react";
import { useNotifications } from "../../hooks/useNotifications";
import { formatDistanceToNow } from "date-fns";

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

  return (
    <div
      className={`fixed inset-0 z-40 ${
        isOpen ? "pointer-events-auto" : "pointer-events-none"
      }`}
      aria-hidden={!isOpen}
    >
      {/* Backdrop */}
      <div
        className={`absolute inset-0 bg-black dark:bg-gray-800 transition-opacity ${
          isOpen ? "opacity-30" : "opacity-0"
        }`}
        onClick={onClose}
      />
      {/* Panel */}
      <aside
        className={`absolute right-0 top-0 h-full w-full sm:w-[380px] bg-[var(--theme-surface)] shadow-xl border-l border-gray-200 transform transition-transform ${
          isOpen ? "translate-x-0" : "translate-x-full"
        }`}
        role="dialog"
        aria-label="Notifications"
      >
        <div className="flex items-center justify-between p-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
          <button
            onClick={onClose}
            className="p-2 rounded hover:bg-gray-100 dark:hover:bg-gray-700"
            aria-label="Close notifications"
          >
            <X className="h-5 w-5 text-gray-600" />
          </button>
        </div>
        <div className="p-3 overflow-y-auto h-[calc(100%-56px)]">
          {loading ? (
            <div className="p-3 text-sm text-gray-500">
              Loading notifications...
            </div>
          ) : unreadNotifications.length === 0 ? (
            <div className="p-3 text-sm text-gray-500 dark:text-gray-300">
              You're all caught up.
            </div>
          ) : (
            <div className="space-y-2">
              {unreadNotifications.map((n) => (
                <div
                  key={n.id}
                  className="p-3 border rounded-lg hover:bg-[#FAF9F5] dark:hover:bg-gray-700 cursor-pointer"
                  onClick={() => markNotificationAsRead(n.id)}
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-medium text-gray-900 dark:text-gray-100">
                        {n.title}
                      </h4>
                      <p className="text-sm text-gray-700 dark:text-gray-300">
                        {n.message}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500">
                      {formatDistanceToNow(new Date(n.createdAt))} ago
                    </span>
                  </div>
                  {n.actionItemId && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/tasks/${n.actionItemId}`);
                      }}
                      className="mt-2 text-xs text-teal-600 underline hover:text-teal-800"
                    >
                      Related to action item
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

export default NotificationPane;

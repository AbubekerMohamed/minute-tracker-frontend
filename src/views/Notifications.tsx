import { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../hooks/useAuth";
import { useNotifications } from "../hooks/useNotifications";
import { Bell, CheckCheck, Search, Filter } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Notification } from "../types";

type FilterType = "unread" | "read";

export const Notifications = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const {
    unreadNotifications,
    readNotifications,
    loading,
    markNotificationAsRead,
  } = useNotifications(user?.id || "");

  const [filter, setFilter] = useState<FilterType>("unread");
  const [searchTerm, setSearchTerm] = useState("");

  const currentNotifications =
    filter === "unread" ? unreadNotifications : readNotifications;

  const filteredNotifications = useMemo(() => {
    if (!searchTerm.trim()) return currentNotifications;

    const searchLower = searchTerm.toLowerCase();
    return currentNotifications.filter(
      (notification: Notification) =>
        notification.title.toLowerCase().includes(searchLower) ||
        notification.message.toLowerCase().includes(searchLower) ||
        notification.type.toLowerCase().includes(searchLower)
    );
  }, [currentNotifications, searchTerm]);

  const markAll = async () => {
    try {
      await Promise.all(
        unreadNotifications.map((n) => markNotificationAsRead(n.id))
      );
    } catch {
      // no-op; hook already logs
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case "deadline-reminder":
        return "⏰";
      case "overdue-task":
        return "⚠️";
      case "meeting-reminder":
        return "📅";
      case "task-assigned":
        return "📋";
      default:
        return "🔔";
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-gray-800 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-gray-300">
            Notifications
          </h1>
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-500 dark:text-gray-400">
              {unreadNotifications.length} unread notification
              {unreadNotifications.length !== 1 ? "s" : ""}
            </div>
            {unreadNotifications.length > 0 && (
              <button
                onClick={markAll}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-teal-300 dark:border-teal-600 text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-900/20 text-sm transition-colors"
              >
                <CheckCheck className="h-4 w-4" /> Mark all as read
              </button>
            )}
          </div>
        </div>

        {/* Filter Toggle and Search Bar */}
        <div className="mb-6 space-y-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Filter className="h-5 w-5 text-gray-500 dark:text-gray-400" />
              <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                Show:
              </span>
            </div>
            <div className="flex bg-gray-100 dark:bg-gray-700 rounded-lg p-1">
              <button
                onClick={() => setFilter("unread")}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filter === "unread"
                    ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                Unread ({unreadNotifications.length})
              </button>
              <button
                onClick={() => setFilter("read")}
                className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                  filter === "read"
                    ? "bg-white dark:bg-gray-600 text-gray-900 dark:text-gray-100 shadow-sm"
                    : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-200"
                }`}
              >
                Read ({readNotifications.length})
              </button>
            </div>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Search notifications..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 dark:border-gray-600 rounded-lg bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-500 dark:placeholder-gray-400 focus:ring-2 focus:ring-teal-500 focus:border-transparent"
            />
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-gray-500 dark:text-gray-400 text-center">
            Loading notifications...
          </div>
        ) : filteredNotifications.length === 0 ? (
          <div className="py-16 text-center text-gray-500 dark:text-gray-400">
            <Bell className="h-12 w-12 mx-auto text-gray-300 dark:text-gray-600 mb-3" />
            <p className="text-lg font-medium">
              {searchTerm
                ? "No notifications found"
                : filter === "unread"
                ? "You're all caught up!"
                : "No read notifications"}
            </p>
            {searchTerm && (
              <p className="text-sm mt-1">Try adjusting your search terms</p>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {filteredNotifications.map((n) => (
              <div
                key={n.id}
                className={`p-4 border rounded-lg hover:shadow-sm transition-all cursor-pointer ${
                  !n.read
                    ? "bg-white dark:bg-gray-700 border-gray-200 dark:border-gray-600 shadow-sm"
                    : "bg-gray-50 dark:bg-gray-800 border-gray-100 dark:border-gray-700"
                }`}
                onClick={() => !n.read && markNotificationAsRead(n.id)}
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-start gap-3 flex-1">
                    <span className="text-lg mt-0.5">
                      {getNotificationIcon(n.type)}
                    </span>
                    <div className="flex-1">
                      <h4
                        className={`font-medium ${
                          !n.read
                            ? "text-gray-900 dark:text-gray-100"
                            : "text-gray-700 dark:text-gray-300"
                        }`}
                      >
                        {n.title}
                      </h4>
                      <p
                        className={`text-sm mt-1 ${
                          !n.read
                            ? "text-gray-700 dark:text-gray-300"
                            : "text-gray-600 dark:text-gray-400"
                        }`}
                      >
                        {n.message}
                      </p>
                      {n.actionItemId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/actions/${n.actionItemId}`);
                          }}
                          className="mt-2 text-xs text-teal-600 dark:text-teal-400 underline hover:text-teal-800 dark:hover:text-teal-300"
                        >
                          Related to action item
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1">
                    <span className="text-xs text-gray-500 dark:text-gray-400">
                      {formatDistanceToNow(new Date(n.createdAt))} ago
                    </span>
                    {!n.read && (
                      <div className="w-2 h-2 bg-teal-500 rounded-full"></div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

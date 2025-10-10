import { useAuth } from "../hooks/useAuth";
import { useNotifications } from "../hooks/useNotifications";
import { Bell, CheckCheck } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export const Notifications = () => {
  const { user } = useAuth();
  const { notifications, loading, markNotificationAsRead } = useNotifications(
    user?.id || ""
  );

  const markAll = async () => {
    try {
      await Promise.all(
        (notifications || []).map((n) => markNotificationAsRead(n.id))
      );
    } catch {
      // no-op; hook already logs
    }
  };

  return (
    <div className="p-6 bg-white dark:bg-gray-800">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <div className="flex items-center gap-3">
            <div className="text-sm text-gray-500">
              {notifications.length} unread notification
              {notifications.length !== 1 ? "s" : ""}
            </div>
            {notifications.length > 0 && (
              <button
                onClick={markAll}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg border border-teal-300 text-teal-700 hover:bg-teal-50 text-sm"
              >
                <CheckCheck className="h-4 w-4" /> Mark all as read
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="p-6 text-sm text-gray-500">
            Loading notifications...
          </div>
        ) : notifications.length === 0 ? (
          <div className="py-16 text-center text-gray-500">
            <Bell className="h-12 w-12 mx-auto text-gray-300" />
            <p className="mt-3">You're all caught up.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map((n) => (
              <div
                key={n.id}
                className="p-4 bg-white border border-gray-200 rounded-lg hover:shadow-sm transition cursor-pointer"
                onClick={() => markNotificationAsRead(n.id)}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="font-medium text-gray-900">{n.title}</h4>
                    <p className="text-sm text-gray-700">{n.message}</p>
                  </div>
                  <span className="text-xs text-gray-500">
                    {formatDistanceToNow(new Date(n.createdAt))} ago
                  </span>
                </div>
                {n.actionItemId && (
                  <div className="mt-2 text-xs text-gray-500">
                    Related to action item
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

import { useAuth } from "../hooks/useAuth";
import { NotificationList } from "../components/Notifications/NotificationList";
import { useNotifications } from "../hooks/useNotifications";

export const Notifications = () => {
  const { user } = useAuth();
  const { notifications } = useNotifications(user?.id || "");

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Notifications</h1>
          <div className="text-sm text-gray-500">
            {notifications.length} unread notification
            {notifications.length !== 1 ? "s" : ""}
          </div>
        </div>
        <NotificationList userId={user?.id || ""} />
      </div>
    </div>
  );
};

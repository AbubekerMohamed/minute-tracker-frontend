import { useNotifications } from "../../hooks/useNotifications";
import { useNavigate } from "react-router-dom";
import { Chip } from "../Common/Chip";
import { formatDistanceToNow } from "date-fns";

interface NotificationListProps {
  userId: string;
}

export const NotificationList = ({ userId }: NotificationListProps) => {
  const { unreadNotifications, loading, markNotificationAsRead } =
    useNotifications(userId);
  const navigate = useNavigate();

  if (loading) return <div>Loading notifications...</div>;

  return (
    <div className="space-y-2">
      {unreadNotifications.length === 0 ? (
        <p className="text-gray-500">No new notifications</p>
      ) : (
        unreadNotifications.map((notification) => (
          <div
            key={notification.id}
            className="p-3 border rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700 cursor-pointer"
            onClick={() => markNotificationAsRead(notification.id)}
          >
            <div className="flex justify-between items-start">
              <div>
                <h4 className="font-medium">{notification.title}</h4>
                <p className="text-sm text-gray-600 dark:text-gray-300">
                  {notification.message}
                </p>
              </div>
              <Chip color="gray">
                {formatDistanceToNow(new Date(notification.createdAt))} ago
              </Chip>
            </div>
            {notification.actionItemId && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/actions/${notification.actionItemId}`);
                }}
                className="mt-2 text-xs text-teal-600 underline hover:text-teal-800"
              >
                Related to action item
              </button>
            )}
          </div>
        ))
      )}
    </div>
  );
};

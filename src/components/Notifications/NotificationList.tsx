import { useNotifications } from "../../hooks/useNotifications";
import { Chip } from "../Common/Chip";
import { formatDistanceToNow } from "date-fns";

interface NotificationListProps {
  userId: string;
}

export const NotificationList = ({ userId }: NotificationListProps) => {
  const { unreadNotifications, loading, markNotificationAsRead } =
    useNotifications(userId);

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
              <div className="mt-2 text-xs text-gray-500 dark:text-gray-300">
                Related to action item
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
};

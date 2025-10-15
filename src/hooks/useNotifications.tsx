import { useEffect, useState } from "react";
import {
  getUnreadNotifications,
  getAllNotifications,
  markAsRead,
} from "../services/notificationService";
import { Notification } from "../types";

export const useNotifications = (userId: string) => {
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAllNotifications = async () => {
    setLoading(true);
    try {
      const data = await getAllNotifications(userId);
      setAllNotifications(data);
    } catch (error) {
      console.error("Failed to fetch notifications", error);
    } finally {
      setLoading(false);
    }
  };

  const markNotificationAsRead = async (id: string) => {
    try {
      await markAsRead(id);
      setAllNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
    } catch (error) {
      console.error("Failed to mark notification as read", error);
    }
  };

  useEffect(() => {
    if (userId) {
      fetchAllNotifications();
      const interval = setInterval(fetchAllNotifications, 60000); // Refresh every minute
      return () => clearInterval(interval);
    } else {
      // Clear notifications when user logs out
      setAllNotifications([]);
    }
  }, [userId]);

  const unreadNotifications = allNotifications.filter((n) => !n.read);
  const readNotifications = allNotifications.filter((n) => n.read);

  return {
    allNotifications,
    unreadNotifications,
    readNotifications,
    loading,
    markNotificationAsRead,
    refreshNotifications: fetchAllNotifications,
  };
};

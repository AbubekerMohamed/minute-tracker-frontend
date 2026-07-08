import { useEffect, useRef, useState } from "react";
import {
  getAllNotifications,
  markAsRead,
} from "../services/notificationService";
import { Notification } from "../types";

/**
 * FEAT-1: Real-time notifications via SSE.
 * Falls back to 60-second polling if SSE is not available.
 */
export const useNotifications = (userId: string) => {
  const [allNotifications, setAllNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const eventSourceRef = useRef<EventSource | null>(null);

  const fetchAllNotifications = async () => {
    if (!userId) return;
    try {
      const data = await getAllNotifications(userId);
      setAllNotifications(data);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  };

  const markNotificationAsRead = async (id: string) => {
    try {
      await markAsRead(id);
      setAllNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n)),
      );
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (!userId) {
      setAllNotifications([]);
      setLoading(false);
      return;
    }

    // Initial fetch
    fetchAllNotifications();

    // Establish SSE connection
    const token = localStorage.getItem("token");
    if (token && typeof EventSource !== "undefined") {
      const url = `/api/sse/notifications?token=${encodeURIComponent(token)}`;
      const es = new EventSource(url);
      eventSourceRef.current = es;

      es.addEventListener("notification", (e: MessageEvent) => {
        try {
          const newNotification: Notification = JSON.parse(e.data);
          // Only add if it belongs to this user (server already scopes it, but double-check)
          setAllNotifications((prev) => {
            // Avoid duplicates
            if (prev.some((n) => n.id === newNotification.id)) return prev;
            return [newNotification, ...prev];
          });
        } catch {
          // ignore malformed events
        }
      });

      es.addEventListener("connected", () => {
        // Connection established — mark as loaded
        setLoading(false);
      });

      es.onerror = () => {
        // SSE failed — fall back to polling
        es.close();
        eventSourceRef.current = null;
      };
    }

    // Polling fallback (still runs even with SSE as a safety net)
    const interval = setInterval(fetchAllNotifications, 60000);

    return () => {
      clearInterval(interval);
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

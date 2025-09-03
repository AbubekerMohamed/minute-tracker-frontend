import axios from "axios";

const API_BASE_URL =
  import.meta.env.VITE_BACKEND_BASE_URL || "http://localhost:4000";

export const getUnreadNotifications = async (userId: string) => {
  const response = await axios.get(`${API_BASE_URL}/api/notifications/unread`, {
    params: { userId },
  });
  return response.data;
};

export const markAsRead = async (notificationId: string) => {
  await axios.patch(`${API_BASE_URL}/api/notifications/${notificationId}/read`);
};

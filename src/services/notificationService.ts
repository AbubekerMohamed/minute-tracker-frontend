import axios from "axios";

const API_BASE_URL = "";

export const getUnreadNotifications = async (userId: string) => {
  const response = await axios.get(`${API_BASE_URL}/api/notifications/unread`, {
    params: { userId },
  });
  return response.data;
};

export const getAllNotifications = async (userId: string) => {
  const response = await axios.get(`${API_BASE_URL}/api/notifications`, {
    params: { userId },
  });
  return response.data;
};

export const markAsRead = async (notificationId: string) => {
  await axios.patch(`${API_BASE_URL}/api/notifications/${notificationId}/read`);
};

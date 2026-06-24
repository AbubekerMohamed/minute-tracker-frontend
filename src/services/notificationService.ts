import { api } from "./api";

export const getUnreadNotifications = async (userId: string) => {
  const response = await api.get(`/api/notifications/unread`, {
    params: { userId },
  });
  return response.data;
};

export const getAllNotifications = async (userId: string) => {
  const response = await api.get(`/api/notifications`, {
    params: { userId },
  });
  return response.data;
};

export const markAsRead = async (notificationId: string) => {
  await api.patch(`/api/notifications/${notificationId}/read`);
};

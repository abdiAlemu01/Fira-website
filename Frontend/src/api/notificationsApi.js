import { api } from "./client";

export const notificationsApi = {
  list: () =>
    api.get("/notifications").then((res) => ({
      notifications: res.data.data,
      unreadCount: res.data.unreadCount || 0,
    })),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch("/notifications/read-all"),
};

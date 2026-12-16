import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { notificationsApi } from "../api/notificationsApi";
import { queryKeys } from "../lib/queryClient";
import { useAuthStore } from "../store/useAuthStore";

const useNotificationsKey = () => {
  const userId = useAuthStore((s) => s.user?.id);
  return { userId, key: queryKeys.notifications(userId) };
};

export const useNotifications = () => {
  const { userId, key } = useNotificationsKey();
  return useQuery({
    queryKey: key,
    queryFn: notificationsApi.list,
    enabled: Boolean(userId),
    refetchInterval: 30_000,
  });
};

// Optimistic: the badge updates instantly, rolled back if the request fails.
const useOptimisticNotificationUpdate = (mutationFn, applyUpdate) => {
  const queryClient = useQueryClient();
  const { key } = useNotificationsKey();
  return useMutation({
    mutationFn,
    onMutate: async (variables) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData(key);
      if (previous) queryClient.setQueryData(key, applyUpdate(previous, variables));
      return { previous };
    },
    onError: (_error, _variables, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
    },
  });
};

export const useMarkNotificationRead = () =>
  useOptimisticNotificationUpdate(notificationsApi.markRead, (data, id) => ({
    notifications: data.notifications.map((n) =>
      n.id === id ? { ...n, read_at: n.read_at || new Date().toISOString() } : n
    ),
    unreadCount: Math.max(0, data.unreadCount - 1),
  }));

export const useMarkAllNotificationsRead = () =>
  useOptimisticNotificationUpdate(notificationsApi.markAllRead, (data) => ({
    notifications: data.notifications.map((n) => ({ ...n, read_at: n.read_at || new Date().toISOString() })),
    unreadCount: 0,
  }));

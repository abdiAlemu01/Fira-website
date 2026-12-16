import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chatApi } from "../api/chatApi";
import { queryKeys } from "../lib/queryClient";
import { useAuthStore } from "../store/useAuthStore";

const MESSAGES_REFRESH_MS = 8_000;
const CONVERSATIONS_REFRESH_MS = 30_000;

export const useConversations = ({ enabled = true } = {}) => {
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: queryKeys.conversations(userId),
    queryFn: chatApi.listConversations,
    enabled: Boolean(userId) && enabled,
    refetchInterval: CONVERSATIONS_REFRESH_MS,
  });
};

export const useUnreadMessageCount = () => {
  const { data = [] } = useConversations();
  return data.reduce((sum, c) => sum + (c.unread_count || 0), 0);
};

export const useMessages = (conversationId) => {
  const queryClient = useQueryClient();
  const userId = useAuthStore((s) => s.user?.id);
  return useQuery({
    queryKey: queryKeys.messages(conversationId),
    queryFn: async () => {
      const serverMessages = await chatApi.listMessages(conversationId);
      // Opening a thread marks it read on the server: reflect that in the list.
      queryClient.setQueryData(queryKeys.conversations(userId), (list) =>
        list?.map((c) => (c.id === conversationId ? { ...c, unread_count: 0 } : c))
      );
      // Keep optimistic messages that are still sending/failed.
      const local = (queryClient.getQueryData(queryKeys.messages(conversationId)) || []).filter(
        (m) => m.localStatus
      );
      return [...serverMessages, ...local];
    },
    enabled: Boolean(conversationId),
    refetchInterval: MESSAGES_REFRESH_MS,
  });
};

export const useOpenConversation = () =>
  useMutation({ mutationFn: chatApi.openConversation });

// Sends with an optimistic bubble ("sending..."), replaced on success or
// marked as failed (with retry) on error.
export const useSendMessage = (conversationId) => {
  const queryClient = useQueryClient();
  const user = useAuthStore((s) => s.user);
  const messagesKey = queryKeys.messages(conversationId);

  const setMessages = (updater) => queryClient.setQueryData(messagesKey, (list = []) => updater(list));

  return useMutation({
    mutationFn: ({ body, orderId }) => chatApi.sendMessage({ conversationId, body, orderId }),
    onMutate: async ({ body, orderId, retryOf }) => {
      await queryClient.cancelQueries({ queryKey: messagesKey });
      const tempId = retryOf || `temp-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const optimistic = {
        id: tempId,
        body,
        order_id: orderId || null,
        sender_id: user.id,
        sender_name: user.full_name,
        sender_role: user.role,
        created_at: new Date().toISOString(),
        read_at: null,
        localStatus: "sending",
      };
      setMessages((list) =>
        retryOf ? list.map((m) => (m.id === retryOf ? optimistic : m)) : [...list, optimistic]
      );
      return { tempId };
    },
    onSuccess: (message, _vars, { tempId }) => {
      // A background refresh may already contain the saved message: drop that
      // copy and put the confirmed message where the optimistic one was.
      setMessages((list) =>
        list.filter((m) => m.id !== message.id).map((m) => (m.id === tempId ? message : m))
      );
      queryClient.invalidateQueries({ queryKey: queryKeys.conversations(user.id) });
    },
    onError: (_error, _vars, context) => {
      if (!context) return;
      setMessages((list) =>
        list.map((m) => (m.id === context.tempId ? { ...m, localStatus: "failed" } : m))
      );
    },
  });
};

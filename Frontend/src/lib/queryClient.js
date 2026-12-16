import { QueryClient } from "@tanstack/react-query";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: true,
      // Don't retry client errors (403/404/...), retry network/5xx once.
      retry: (failureCount, error) => {
        const status = error?.response?.status;
        if (status && status < 500 && status !== 429) return false;
        return failureCount < 1;
      },
    },
    mutations: {
      retry: false,
    },
  },
});

// Central query keys so invalidation stays consistent across features.
export const queryKeys = {
  me: ["me"],
  products: {
    all: ["products"],
    list: (params) => ["products", "list", params],
    detail: (id) => ["products", "detail", String(id)],
  },
  orders: {
    all: ["orders"],
    list: (userId) => ["orders", userId],
  },
  customers: ["customers"],
  contactMessages: ["contact-messages"],
  notifications: (userId) => ["notifications", userId],
  conversations: (userId) => ["conversations", userId],
  messages: (conversationId) => ["messages", conversationId],
};

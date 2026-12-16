import { api, unwrap } from "./client";

export const chatApi = {
  listConversations: () => api.get("/chat/conversations").then(unwrap),
  openConversation: (customerId) =>
    api.post("/chat/conversations/open", { customerId }).then(unwrap),
  listMessages: (conversationId) =>
    api.get(`/chat/conversations/${conversationId}/messages`).then(unwrap),
  sendMessage: ({ conversationId, body, orderId }) =>
    api
      .post(`/chat/conversations/${conversationId}/messages`, { body, orderId: orderId || undefined })
      .then(unwrap),
};

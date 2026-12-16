import { api, unwrap } from "./client";

export const ordersApi = {
  list: () => api.get("/orders").then(unwrap),
  create: ({ productId, customProductName, quantity = 1 }) =>
    api
      .post("/orders", productId ? { productId, quantity } : { customProductName, quantity })
      .then(unwrap),
  updateStatus: ({ orderId, status, rejectionReason }) =>
    api.patch(`/orders/${orderId}/status`, { status, rejectionReason }).then(unwrap),
  remove: (orderId) => api.delete(`/orders/${orderId}`).then(unwrap),
};

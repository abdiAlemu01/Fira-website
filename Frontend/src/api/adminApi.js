import { api, unwrap } from "./client";

export const customersApi = {
  list: () => api.get("/customers/all").then(unwrap),
};

// Public "contact us" form messages.
export const contactApi = {
  send: ({ name, phone, message }) => api.post("/messages", { name, phone, message }).then(unwrap),
  list: () => api.get("/messages").then(unwrap),
  remove: (id) => api.delete(`/messages/${id}`).then(unwrap),
};

import { api, unwrap } from "./client";

export const authApi = {
  login: ({ phoneNumber, password }) =>
    api.post("/auth/login", { phoneNumber, password }).then(unwrap),
  register: ({ fullName, phoneNumber, password }) =>
    api.post("/auth/register-customer", { fullName, phoneNumber, password }).then(unwrap),
  me: () => api.get("/auth/me").then(unwrap),
};

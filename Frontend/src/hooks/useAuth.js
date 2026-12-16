import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { authApi } from "../api/authApi";
import { LABELS } from "../constants/labels";
import { queryKeys } from "../lib/queryClient";
import { useAuthStore } from "../store/useAuthStore";

// Starting a new session must never show the previous user's cached data.
const useStartSession = () => {
  const queryClient = useQueryClient();
  const setSession = useAuthStore((s) => s.setSession);
  return (session) => {
    queryClient.clear();
    setSession(session);
  };
};

export const useLogin = () => {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (session) => {
      startSession(session);
      toast.success(LABELS.welcome(session.user.full_name));
    },
  });
};

export const useRegister = () => {
  const startSession = useStartSession();
  return useMutation({
    mutationFn: authApi.register,
    onSuccess: (session) => {
      startSession(session);
      toast.success(LABELS.registered);
    },
  });
};

export const useLogout = () => {
  const queryClient = useQueryClient();
  const logout = useAuthStore((s) => s.logout);
  return () => {
    logout();
    queryClient.clear();
    toast.success(LABELS.loggedOut);
  };
};

// Re-validates the stored session on load (role changes, deleted accounts,
// expired tokens) and tells the user when they were signed out.
export const useSessionSync = () => {
  const token = useAuthStore((s) => s.token);
  const updateUser = useAuthStore((s) => s.updateUser);
  const sessionExpired = useAuthStore((s) => s.sessionExpired);
  const acknowledgeSessionExpired = useAuthStore((s) => s.acknowledgeSessionExpired);
  const queryClient = useQueryClient();

  const { data } = useQuery({
    queryKey: [...queryKeys.me, token],
    queryFn: authApi.me,
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (data) updateUser(data);
  }, [data, updateUser]);

  useEffect(() => {
    if (!sessionExpired) return;
    queryClient.clear();
    toast.error(LABELS.sessionExpired, { id: "session-expired" });
    acknowledgeSessionExpired();
  }, [sessionExpired, acknowledgeSessionExpired, queryClient]);
};

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { contactApi, customersApi } from "../api/adminApi";
import { getErrorMessage } from "../api/client";
import { LABELS } from "../constants/labels";
import { queryKeys } from "../lib/queryClient";

export const useCustomers = () =>
  useQuery({ queryKey: queryKeys.customers, queryFn: customersApi.list });

export const useContactMessages = () =>
  useQuery({ queryKey: queryKeys.contactMessages, queryFn: contactApi.list, refetchInterval: 60_000 });

export const useDeleteContactMessage = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: contactApi.remove,
    onSuccess: (_data, id) => {
      queryClient.setQueryData(queryKeys.contactMessages, (list = []) => list.filter((m) => m.id !== id));
      toast.success(LABELS.messageDeleted);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useSendContactMessage = () =>
  useMutation({ mutationFn: contactApi.send });

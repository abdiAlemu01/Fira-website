import { useCallback, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { ordersApi } from "../api/ordersApi";
import { getErrorMessage } from "../api/client";
import { LABELS } from "../constants/labels";
import { queryKeys } from "../lib/queryClient";
import { useAuthStore } from "../store/useAuthStore";

const useOrdersKey = () => {
  const userId = useAuthStore((s) => s.user?.id);
  return { userId, key: queryKeys.orders.list(userId) };
};

export const useOrders = ({ refetchInterval = 60_000 } = {}) => {
  const { userId, key } = useOrdersKey();
  return useQuery({
    queryKey: key,
    queryFn: ordersApi.list,
    enabled: Boolean(userId),
    refetchInterval,
  });
};

export const usePlaceOrder = () => {
  const queryClient = useQueryClient();
  const { key } = useOrdersKey();
  // `isPending` only updates on the next render, so a fast double click could
  // still send two requests. This ref blocks a second submit synchronously.
  const inFlight = useRef(false);
  const mutation = useMutation({
    mutationFn: ordersApi.create,
    onSuccess: (order) => {
      queryClient.setQueryData(key, (orders = []) => [order, ...orders]);
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      toast.success(LABELS.orderPlaced);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
    onSettled: () => {
      inFlight.current = false;
    },
  });
  const { mutate: rawMutate } = mutation;
  const mutate = useCallback(
    (variables, options) => {
      if (inFlight.current) return;
      inFlight.current = true;
      rawMutate(variables, options);
    },
    [rawMutate]
  );
  return { ...mutation, mutate };
};

export const useUpdateOrderStatus = () => {
  const queryClient = useQueryClient();
  const { key } = useOrdersKey();
  return useMutation({
    mutationFn: ordersApi.updateStatus,
    onSuccess: (updated, { status }) => {
      queryClient.setQueryData(key, (orders = []) =>
        orders.map((order) => (order.id === updated.id ? { ...order, ...updated } : order))
      );
      toast.success(status === "Accepted" ? LABELS.orderAccepted : LABELS.orderRejected);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      // Someone else may have reviewed it: refresh to show the real state.
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    },
  });
};

export const useDeleteOrder = ({ successMessage = LABELS.orderCancelled } = {}) => {
  const queryClient = useQueryClient();
  const { key } = useOrdersKey();
  return useMutation({
    mutationFn: ordersApi.remove,
    onSuccess: (_data, orderId) => {
      queryClient.setQueryData(key, (orders = []) => orders.filter((o) => o.id !== orderId));
      toast.success(successMessage);
    },
    onError: (error) => {
      toast.error(getErrorMessage(error));
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
    },
  });
};

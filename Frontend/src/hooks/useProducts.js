import { keepPreviousData, useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "react-hot-toast";
import { productsApi } from "../api/productsApi";
import { getErrorMessage } from "../api/client";
import { LABELS } from "../constants/labels";
import { queryKeys } from "../lib/queryClient";

export const PRODUCTS_PAGE_SIZE = 24;

export const useProductList = ({ search = "", sort = "newest" } = {}) =>
  useInfiniteQuery({
    queryKey: queryKeys.products.list({ search, sort }),
    queryFn: ({ pageParam }) =>
      productsApi.list({ page: pageParam, limit: PRODUCTS_PAGE_SIZE, search, sort }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.pagination?.hasMore ? lastPage.pagination.page + 1 : undefined,
    placeholderData: keepPreviousData,
    select: (data) => ({
      products: data.pages.flatMap((page) => page.products),
      total: data.pages[0]?.pagination?.total ?? 0,
    }),
  });

export const useProduct = (id) => {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: queryKeys.products.detail(id),
    queryFn: () => productsApi.get(id),
    enabled: Boolean(id),
    // Show the card data from the list instantly while the full product loads.
    placeholderData: () => {
      const lists = queryClient.getQueriesData({ queryKey: [...queryKeys.products.all, "list"] });
      for (const [, data] of lists) {
        const match = data?.pages?.flatMap((p) => p.products).find((p) => String(p.id) === String(id));
        if (match) return match;
      }
      return undefined;
    },
  });
};

const useProductMutation = (mutationFn, successMessage) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (product) => {
      if (product?.id && product.images) {
        queryClient.setQueryData(queryKeys.products.detail(product.id), product);
      }
      queryClient.invalidateQueries({ queryKey: [...queryKeys.products.all, "list"] });
      toast.success(successMessage);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

export const useCreateProduct = () =>
  useProductMutation(({ fields, onProgress }) => productsApi.create(fields, onProgress), LABELS.productCreated);

export const useUpdateProduct = (id) =>
  useProductMutation(({ fields, onProgress }) => productsApi.update(id, fields, onProgress), LABELS.productSaved);

export const useDeleteProduct = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: productsApi.remove,
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: queryKeys.products.detail(id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.products.all });
      queryClient.invalidateQueries({ queryKey: queryKeys.orders.all });
      toast.success(LABELS.productDeleted);
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
};

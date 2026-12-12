import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { NewCategory } from "../types/Category";
import { createCategoryRequest } from "../api/categoriesApi";
import { showToast } from "@/lib/toast";

export const useCreateCategory = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (category: NewCategory) =>
      await createCategoryRequest(category),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["get_category_list"] });
      showToast("Created category successfully", "success");
    },
    onError: (error) => {
      showToast(error?.message || "Create category error", "error");
    },
  });
};

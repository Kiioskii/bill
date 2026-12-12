import { useInfiniteQuery } from "@tanstack/react-query";
import type { UUID } from "../types/Documents";
import { listDocumentsByCategoryRequest } from "../api/documentsApi";

export const useDocumentList = (
  categoryId: UUID,
  opts?: {
    enabled?: boolean;
    pageSize?: number;
  }
) => {
  const pageSize = opts?.pageSize ?? 50;
  return useInfiniteQuery({
    queryKey: ["category_document", categoryId],
    queryFn: ({ pageParam }) =>
      listDocumentsByCategoryRequest(categoryId, pageSize, pageParam),
    initialPageParam: null as string | null,
    enabled: opts?.enabled ?? true,
    staleTime: 30 * 1000,
    // Backend nie zwraca kursora (i oczekuje parametru `index`, nie `cursor`),
    // więc na razie pobieramy jedną stronę.
    getNextPageParam: (): string | null => null,
  });
};

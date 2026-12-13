"use client";

import {
  type QueryKey,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { parseAsInteger, useQueryState } from "nuqs";
import { useCallback, useEffect, useRef } from "react";
import { REPORT_LIST_PAGE_SIZE } from "@/lib/pagination/constants";
import type { TPaginatedResult } from "@/types";
import { useIsMobile } from "./use-mobile";

export interface ListPageParams {
  limit: number;
  page: number;
  search?: string;
}

export interface ResponsiveListOptions<TItem> {
  fetchPage: (params: ListPageParams) => Promise<TPaginatedResult<TItem>>;
  infiniteKey: (params: { limit: number; search?: string }) => QueryKey;
  limit?: number;
  pageKey: (params: ListPageParams) => QueryKey;
}

/**
 * A list that pages on desktop and scrolls infinitely on mobile. Only the
 * query for the current layout runs. Page and search live in the URL.
 */
export function useResponsiveList<TItem>({
  fetchPage,
  infiniteKey,
  limit = REPORT_LIST_PAGE_SIZE,
  pageKey,
}: ResponsiveListOptions<TItem>) {
  const isMobile = useIsMobile();
  const queryClient = useQueryClient();
  const [page, setPage] = useQueryState(
    "page",
    parseAsInteger.withDefault(1).withOptions({ scroll: false }),
  );
  const [search] = useQueryState("search", { defaultValue: "" });
  const previousSearchRef = useRef(search);

  useEffect(() => {
    if (previousSearchRef.current === search) {
      return;
    }

    previousSearchRef.current = search;
    void setPage(1);
  }, [search, setPage]);

  const pagedQuery = useQuery({
    queryKey: pageKey({ page, limit, search }),
    queryFn: () => fetchPage({ page, limit, search }),
    enabled: !isMobile,
  });
  const firstPageKey = pageKey({ page: 1, limit, search });
  const infiniteQuery = useInfiniteQuery({
    queryKey: infiniteKey({ limit, search }),
    queryFn: ({ pageParam }) => fetchPage({ page: pageParam, limit, search }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) =>
      lastPage.meta.hasNextPage ? lastPage.meta.page + 1 : undefined,
    enabled: isMobile,
    // Start the feed from the first page if it is already cached (e.g.
    // prefetched on the server) instead of fetching it again.
    initialData: () => {
      const firstPage =
        queryClient.getQueryData<TPaginatedResult<TItem>>(firstPageKey);

      return firstPage ? { pages: [firstPage], pageParams: [1] } : undefined;
    },
    initialDataUpdatedAt: () =>
      queryClient.getQueryState(firstPageKey)?.dataUpdatedAt,
  });

  const { fetchNextPage, hasNextPage, isFetchingNextPage } = infiniteQuery;
  const loadMore = useCallback(() => {
    if (isMobile && hasNextPage && !isFetchingNextPage) {
      void fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage, isFetchingNextPage, isMobile]);

  const activeQuery = isMobile ? infiniteQuery : pagedQuery;
  const items = isMobile
    ? (infiniteQuery.data?.pages.flatMap((result) => result.items) ?? [])
    : (pagedQuery.data?.items ?? []);

  return {
    isError: activeQuery.isError,
    isLoading: activeQuery.isLoading,
    isMobile,
    items,
    /** Desktop paging; null on mobile or before the first page loads. */
    pagination:
      !isMobile && pagedQuery.data
        ? {
            currentPage: pagedQuery.data.meta.page,
            totalPages: pagedQuery.data.meta.totalPages,
            onPageChange: (nextPage: number) => {
              void setPage(nextPage);
            },
          }
        : null,
    /** Mobile infinite scroll. */
    feed: {
      canLoadMore: isMobile && Boolean(hasNextPage) && !isFetchingNextPage,
      isLoadingMore: isFetchingNextPage,
      loadMore,
    },
  };
}

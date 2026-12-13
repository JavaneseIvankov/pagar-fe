"use client";

import { queryKeys } from "@/lib/query-keys";
import { fetchPublicReviews } from "@/rpc";
import { useResponsiveList } from "./use-responsive-list";

export function usePublicReviewList() {
  return useResponsiveList({
    fetchPage: fetchPublicReviews,
    pageKey: queryKeys.publicReviews.list,
    infiniteKey: queryKeys.publicReviews.infinite,
  });
}

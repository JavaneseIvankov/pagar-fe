"use client";

import { queryKeys } from "@/lib/query-keys";
import { fetchSppgReviews } from "@/rpc";
import { useResponsiveList } from "./use-responsive-list";

export function useSppgReviewList() {
  return useResponsiveList({
    fetchPage: fetchSppgReviews,
    pageKey: queryKeys.sppgReviews.list,
    infiniteKey: queryKeys.sppgReviews.infinite,
  });
}

"use client";

import { queryKeys } from "@/lib/query-keys";
import { fetchSppgReports } from "@/rpc";
import { useResponsiveList } from "./use-responsive-list";

export function useSppgReportList() {
  return useResponsiveList({
    fetchPage: fetchSppgReports,
    pageKey: queryKeys.reports.list,
    infiniteKey: queryKeys.reports.infinite,
  });
}

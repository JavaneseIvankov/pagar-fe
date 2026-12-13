"use server";

import {
  type ApiDataResponse,
  type ApiPeriodicReports,
  mapPeriodicReportsDtoToDomain,
  type TSppgPeriodicReport,
} from "@/types";
import { createServerRpc } from "./server-rpc";

const PERIODIC_REPORTS_PAGE_SIZE = 100;

export interface FetchSppgPeriodicReportsParams {
  endDate: string;
  startDate: string;
}

/**
 * Monthly totals are summed on our side, so every report of the period is
 * needed, not just the backend's default first page.
 */
export const fetchSppgPeriodicReports = createServerRpc(
  "fetchSppgPeriodicReports",
  async (
    { api },
    { endDate, startDate }: FetchSppgPeriodicReportsParams,
  ): Promise<TSppgPeriodicReport[]> => {
    const fetchPage = async (page: number) => {
      const response = await api.get<ApiDataResponse<ApiPeriodicReports>>(
        "/sppg/periodic_reports",
        {
          query: {
            start_date: startDate,
            end_date: endDate,
            page,
            limit: PERIODIC_REPORTS_PAGE_SIZE,
          },
        },
      );

      return response.data;
    };
    const firstPage = await fetchPage(1);
    const totalPages = Math.max(
      1,
      Number(firstPage.pagination?.totalPages) || 1,
    );
    const otherPages = await Promise.all(
      Array.from({ length: totalPages - 1 }, (_, index) =>
        fetchPage(index + 2),
      ),
    );

    return mapPeriodicReportsDtoToDomain({
      reports: [firstPage, ...otherPages].flatMap((page) => page.reports ?? []),
    });
  },
);

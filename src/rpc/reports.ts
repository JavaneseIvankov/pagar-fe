"use server";

import { ApiClientError } from "@/lib/api";
import { requireCurrentRole } from "@/lib/auth/server";
import {
  normalizePageParams,
  type PageParams,
  toPaginatedResult,
} from "@/lib/pagination/to-paginated-result";
import {
  type ApiDailyReport,
  type ApiDataResponse,
  type ApiListResponse,
  type ApiReview,
  type ApiSppgReview,
  mapPublicReviewDtoToDomain,
  mapSppgReportDetailDtoToDomain,
  mapSppgReportDtoToDomain,
  mapSppgReviewDtoToDomain,
  type TPaginatedResult,
  type TPublicReview,
  type TSppgReport,
  type TSppgReportDetail,
  type TSppgReview,
} from "@/types";
import { createServerRpc } from "./server-rpc";

const RELATED_REPORTS_COUNT = 2;

export interface FetchSppgReviewListParams {
  limit?: number;
  page?: number;
}

export interface FetchReportListParams {
  limit?: number;
  page?: number;
  search?: string;
}

/**
 * Reading reports and reviews is public: every visitor, signed in or not,
 * uses the same anonymous endpoints (`auth: false`), so the data never
 * depends on who is looking and a stale token cannot break these pages.
 */
const PUBLIC_DASHBOARD_PATH = "/public/dashboard";
const PUBLIC_READ_OPTIONS = { auth: false } as const;

function toListQuery(page: PageParams, search?: string) {
  return { ...page, search: search?.trim() || undefined };
}

export const fetchSppgReports = createServerRpc(
  "fetchSppgReports",
  async (
    { api },
    params?: FetchReportListParams,
  ): Promise<TPaginatedResult<TSppgReport>> => {
    const page = normalizePageParams(params);
    const response = await api.get<ApiListResponse<ApiDailyReport>>(
      `${PUBLIC_DASHBOARD_PATH}/sppg_reports`,
      { ...PUBLIC_READ_OPTIONS, query: toListQuery(page, params?.search) },
    );

    return toPaginatedResult(
      response.data.map(mapSppgReportDtoToDomain),
      response.meta,
      page,
    );
  },
);

export const fetchPublicReviews = createServerRpc(
  "fetchPublicReviews",
  async (
    { api },
    params?: FetchReportListParams,
  ): Promise<TPaginatedResult<TPublicReview>> => {
    const page = normalizePageParams(params);
    const response = await api.get<ApiListResponse<ApiReview>>(
      `${PUBLIC_DASHBOARD_PATH}/reviews`,
      { ...PUBLIC_READ_OPTIONS, query: toListQuery(page, params?.search) },
    );

    return toPaginatedResult(
      response.data.map(mapPublicReviewDtoToDomain),
      response.meta,
      page,
    );
  },
);

export const fetchSppgReviews = createServerRpc(
  "fetchSppgReviews",
  async (
    { api },
    params?: FetchSppgReviewListParams,
  ): Promise<TPaginatedResult<TSppgReview>> => {
    await requireCurrentRole(
      ["SPPG"],
      "Laporan masyarakat hanya tersedia untuk akun SPPG.",
    );
    const page = normalizePageParams(params);
    const response = await api.get<ApiListResponse<ApiSppgReview>>(
      "/sppg/reviews",
      { query: page },
    );

    return toPaginatedResult(
      response.data.map(mapSppgReviewDtoToDomain),
      response.meta,
      page,
    );
  },
);

/** Returns `null` when the report does not exist. */
export const fetchSppgReportDetail = createServerRpc(
  "fetchSppgReportDetail",
  async ({ api }, id: string): Promise<TSppgReportDetail | null> => {
    const reportsPath = `${PUBLIC_DASHBOARD_PATH}/sppg_reports`;

    try {
      const [detail, latest] = await Promise.all([
        api.get<ApiDataResponse<ApiDailyReport>>(
          `${reportsPath}/${encodeURIComponent(id)}`,
          PUBLIC_READ_OPTIONS,
        ),
        api.get<ApiListResponse<ApiDailyReport>>(reportsPath, {
          ...PUBLIC_READ_OPTIONS,
          query: { page: 1, limit: RELATED_REPORTS_COUNT + 1 },
        }),
      ]);
      const relatedReports = latest.data
        .map(mapSppgReportDtoToDomain)
        .filter((report) => report.id !== id)
        .slice(0, RELATED_REPORTS_COUNT);

      return mapSppgReportDetailDtoToDomain(detail.data, relatedReports);
    } catch (error) {
      if (error instanceof ApiClientError && error.status === 404) {
        return null;
      }

      throw error;
    }
  },
);

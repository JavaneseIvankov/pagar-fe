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
 * Public and school accounts read the same dashboards from different
 * backend prefixes.
 */
async function getDashboardPrefix() {
  const session = await requireCurrentRole(
    ["PUBLIC", "SCHOOL"],
    "Halaman laporan hanya tersedia untuk akun publik dan sekolah.",
  );

  return session.user.role === "PUBLIC" ? "/public" : "/school";
}

function toListQuery(page: PageParams, search?: string) {
  return { ...page, search: search?.trim() || undefined };
}

export const fetchSppgReports = createServerRpc(
  "fetchSppgReports",
  async (
    { api },
    params?: FetchReportListParams,
  ): Promise<TPaginatedResult<TSppgReport>> => {
    const prefix = await getDashboardPrefix();
    const page = normalizePageParams(params);
    const response = await api.get<ApiListResponse<ApiDailyReport>>(
      `${prefix}/dashboard/sppg_reports`,
      { query: toListQuery(page, params?.search) },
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
    const prefix = await getDashboardPrefix();
    const page = normalizePageParams(params);
    const response = await api.get<ApiListResponse<ApiReview>>(
      `${prefix}/dashboard/reviews`,
      { query: toListQuery(page, params?.search) },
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
    const prefix = await getDashboardPrefix();
    const reportsPath = `${prefix}/dashboard/sppg_reports`;

    try {
      const [detail, latest] = await Promise.all([
        api.get<ApiDataResponse<ApiDailyReport>>(
          `${reportsPath}/${encodeURIComponent(id)}`,
        ),
        api.get<ApiListResponse<ApiDailyReport>>(reportsPath, {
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

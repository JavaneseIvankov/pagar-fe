"use server";

import {
  normalizePageParams,
  toPaginatedResult,
} from "@/lib/pagination/to-paginated-result";
import {
  type ApiAdminDashboard,
  type ApiDataResponse,
  type ApiListResponse,
  type ApiMessageResponse,
  type ApiReview,
  mapAdminComplaintDtoToDomain,
  mapAdminComplaintStatusToReviewStatus,
  mapAdminDashboardDtoToDomain,
  type TAdminComplaint,
  type TAdminComplaintStatus,
  type TAdminDashboard,
  type TPaginatedResult,
} from "@/types";
import { createServerRpc } from "./server-rpc";

const ADMIN_REVIEWS_PAGE_SIZE = 10;

export interface FetchAdminDashboardReviewsParams {
  limit?: number;
  page?: number;
}

export const fetchAdminDashboard = createServerRpc(
  "fetchAdminDashboard",
  async ({ api }): Promise<TAdminDashboard> => {
    const response =
      await api.get<ApiDataResponse<ApiAdminDashboard>>("/admin/dashboard");

    return mapAdminDashboardDtoToDomain(response.data);
  },
);

export const fetchAdminDashboardReviews = createServerRpc(
  "fetchAdminDashboardReviews",
  async (
    { api },
    params?: FetchAdminDashboardReviewsParams,
  ): Promise<TPaginatedResult<TAdminComplaint>> => {
    const page = normalizePageParams(params, ADMIN_REVIEWS_PAGE_SIZE);
    const response = await api.get<ApiListResponse<ApiReview>>(
      "/admin/reviews",
      { query: page },
    );

    return toPaginatedResult(
      response.data.map(mapAdminComplaintDtoToDomain),
      response.meta,
      page,
    );
  },
);

export const updateAdminComplaintStatus = createServerRpc(
  "updateAdminComplaintStatus",
  async (
    { api },
    input: { idReview: string; status: TAdminComplaintStatus },
  ): Promise<{ message: string }> => {
    const response = await api.patch<ApiMessageResponse>(
      `/admin/reviews/${encodeURIComponent(input.idReview)}/status`,
      {
        body: {
          status_review: mapAdminComplaintStatusToReviewStatus(input.status),
        },
      },
    );

    return { message: response.message ?? "Status keluhan diperbarui." };
  },
);

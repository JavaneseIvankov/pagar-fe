"use server";

import { requireCurrentRole } from "@/lib/auth/server";
import {
  type ApiCreatedReview,
  type ApiDataResponse,
  type ApiSppgSummary,
  mapReviewSppgTargetDtoToDomain,
  type TReviewSppgTarget,
} from "@/types";
import { createServerRpc } from "./server-rpc";
import { getImageAttachments, pickFormFields } from "./upload-form";

type ReviewSubmissionRole = "PUBLIC" | "SCHOOL";

export type CurrentReviewSubmissionContext = {
  role: ReviewSubmissionRole;
  targets: TReviewSppgTarget[];
};

export type SubmitCurrentRoleReviewResult = {
  message: string;
};

const REVIEW_FIELDS = ["id_sppg", "title", "description", "rating_score"];
/** The school SPPG list is paginated; reviewers pick from all of them. */
const SCHOOL_SPPG_LIST_LIMIT = 100;

async function getCurrentReviewRole(): Promise<ReviewSubmissionRole> {
  const session = await requireCurrentRole(
    ["PUBLIC", "SCHOOL"],
    "Halaman ini hanya tersedia untuk akun publik dan sekolah.",
  );

  return session.user.role;
}

export const fetchCurrentReviewSubmissionContext = createServerRpc(
  "fetchCurrentReviewSubmissionContext",
  async ({ api }): Promise<CurrentReviewSubmissionContext> => {
    const role = await getCurrentReviewRole();
    const response = await api.get<ApiDataResponse<ApiSppgSummary[]>>(
      role === "PUBLIC" ? "/public/sppg_list" : "/school/sppg_list",
      role === "PUBLIC"
        ? undefined
        : { query: { page: 1, limit: SCHOOL_SPPG_LIST_LIMIT } },
    );

    return {
      role,
      targets: response.data.map(mapReviewSppgTargetDtoToDomain),
    };
  },
);

export const submitCurrentRoleReview = createServerRpc(
  "submitCurrentRoleReview",
  async (
    { api },
    formData: FormData,
  ): Promise<SubmitCurrentRoleReviewResult> => {
    const role = await getCurrentReviewRole();
    const attachments = getImageAttachments(formData, "attachment").slice(0, 1);
    const form = pickFormFields(formData, REVIEW_FIELDS);

    for (const file of attachments) {
      form.append("attachments", file);
    }

    const response = await api.post<ApiDataResponse<ApiCreatedReview>>(
      role === "PUBLIC" ? "/public/reviews" : "/school/review",
      { form },
    );

    return {
      message: `Ulasan berhasil dikirim dengan ID ${response.data.id_review}.`,
    };
  },
);

"use server";

import { UserFacingError } from "@/lib/api";
import type { ApiCreatedDailyReport, ApiDataResponse } from "@/types";
import { createServerRpc } from "./server-rpc";
import { getImageAttachments, pickFormFields } from "./upload-form";

export type SubmitSppgDailyReportResult = {
  id: string;
  message: string;
  totalExpense: number;
};

const DAILY_REPORT_FIELDS = [
  "date_report",
  "menu_name",
  "meal_time",
  "total_portion",
  "description",
  "energy",
  "protein",
  "fat",
  "carbohydrate",
  "budgets",
];

export const submitSppgDailyReport = createServerRpc(
  "submitSppgDailyReport",
  async ({ api }, formData: FormData): Promise<SubmitSppgDailyReportResult> => {
    const attachments = getImageAttachments(formData, "attachments");

    if (attachments.length === 0 || attachments.length > 2) {
      throw new UserFacingError(
        "Lampiran laporan harian harus berjumlah 1 sampai 2 file.",
      );
    }

    const form = pickFormFields(formData, DAILY_REPORT_FIELDS);

    for (const file of attachments) {
      form.append("attachments", file);
    }

    const response = await api.post<ApiDataResponse<ApiCreatedDailyReport>>(
      "/sppg/daily_report",
      { form },
    );

    return {
      id: response.data.id_daily_report,
      message: response.message ?? "Laporan harian berhasil dikirim.",
      totalExpense: Number(response.data.total_expense) || 0,
    };
  },
);

/**
 * Shapes of the Pagar backend responses, as TypeScript types only. Nothing
 * here is checked at runtime: the backend can drift, so mappers read these
 * fields defensively (`?? fallback`) instead of trusting them.
 */

type Nullable<T> = T | null | undefined;

export type ApiRole = "ADMIN" | "PUBLIC" | "SCHOOL" | "SPPG";
export type ApiAccountStatus = "APPROVED" | "PENDING" | "REJECTED";
export type ApiReviewStatus = "INVESTIGASI" | "MENUNGGU" | "SELESAI";

/** Money and ratings sometimes arrive as numeric strings. */
export type ApiNumeric = number | string;

export interface ApiMessageResponse {
  message: string;
  status?: string;
}

export interface ApiDataResponse<T> {
  data: T;
  message?: string;
  status?: string;
}

export interface ApiPaginationMeta {
  currentPage?: Nullable<number>;
  limit?: Nullable<number>;
  totalItems?: Nullable<number>;
  totalPages?: Nullable<number>;
}

/** Most lists put their pagination under `meta`. */
export interface ApiListResponse<T> extends ApiDataResponse<T[]> {
  meta?: ApiPaginationMeta;
}

export interface ApiAttachment {
  entity_type?: string;
  file_category?: Nullable<string>;
  file_type?: Nullable<string>;
  file_url: string;
  id_attachment?: string;
}

export interface ApiBudgetItem {
  id_budget: string;
  item_name: string;
  item_price: ApiNumeric;
}

export interface ApiSppgSummary {
  id_sppg: string;
  sppg_address?: Nullable<string>;
  sppg_name: string;
}

export interface ApiDailyReport {
  attachments?: ApiAttachment[];
  budgets?: ApiBudgetItem[];
  carbohydrate?: Nullable<number>;
  date_report: string;
  energy?: Nullable<number>;
  fat?: Nullable<number>;
  id_daily_report: string;
  id_sppg: string;
  meal_time?: Nullable<string>;
  menu_description?: Nullable<string>;
  menu_name: string;
  protein?: Nullable<number>;
  sppg?: Nullable<Omit<ApiSppgSummary, "id_sppg">>;
  total_portion?: Nullable<number>;
}

export interface ApiReview {
  /** Display label for the reporter, already anonymized by the backend. */
  author_name?: Nullable<string>;
  attachments?: Array<Pick<ApiAttachment, "file_url">>;
  createdAt?: string;
  description?: Nullable<string>;
  id_review: string;
  id_sppg: string;
  is_anonymous?: Nullable<boolean>;
  rating_score?: Nullable<ApiNumeric>;
  school?: Nullable<{ school_name: string }>;
  sppg?: Nullable<{ sppg_name: string }>;
  status_review: ApiReviewStatus;
  title?: Nullable<string>;
  user?: Nullable<{ role?: ApiRole; username: string }>;
}

/** A review as the SPPG that received it sees it. */
export interface ApiSppgReview {
  attachments?: Array<Pick<ApiAttachment, "file_url">>;
  createdAt?: string;
  description?: Nullable<string>;
  id_review: string;
  pelapor?: Nullable<string>;
  rating_score?: Nullable<ApiNumeric>;
  title?: Nullable<string>;
}

export interface ApiSppgDashboard {
  laporan_masyarakat?: ApiReview[];
  riwayat_laporan?: Array<
    Pick<ApiDailyReport, "date_report" | "id_daily_report" | "menu_name">
  >;
  sppg_name: string;
  widgets?: Nullable<{
    rata_rata_kalori?: Nullable<number>;
    sisa_anggaran?: Nullable<number>;
    status_hari_ini?: Nullable<string>;
    total_laporan_masyarakat?: Nullable<number>;
  }>;
}

export interface ApiAdminDashboard {
  recent_complaints?: ApiReview[];
  statistics?: Nullable<{
    totalPublic?: Nullable<number>;
    totalReports?: Nullable<number>;
    totalSchool?: Nullable<number>;
    totalSppg?: Nullable<number>;
  }>;
  vendor_warnings?: Array<{
    jumlah_laporan?: Nullable<number>;
    nama_vendor: string;
    rating?: Nullable<number>;
  }>;
}

export interface ApiPeriodicReports {
  pagination?: ApiPaginationMeta;
  reports?: ApiDailyReport[];
}

export interface ApiManagedAccount {
  bgn_code?: Nullable<string>;
  createdAt: string;
  email: string;
  id_user: string;
  registration_code?: Nullable<string>;
  role: "SCHOOL" | "SPPG";
  username: string;
}

export interface ApiRegisteredUser {
  id_user: string;
  role: ApiRole;
  username: string;
}

export interface ApiLogin {
  token: string;
  user: ApiRegisteredUser;
}

export interface ApiAdminProfile {
  email: string;
  name?: Nullable<string>;
  username: string;
}

export interface ApiPublicProfile {
  email: string;
  username: string;
}

export interface ApiSchoolProfile {
  id_school: string;
  id_user: string;
  school_address?: Nullable<string>;
  school_name: string;
}

export interface ApiSppgProfile {
  id_sppg: string;
  id_user: string;
  sppg_address?: Nullable<string>;
  sppg_name: string;
  user?: Nullable<{
    account_status?: Nullable<ApiAccountStatus>;
    bgn_code?: Nullable<string>;
    email?: Nullable<string>;
    username?: Nullable<string>;
  }>;
}

export interface ApiAccountStatusUpdate {
  account_status: ApiAccountStatus;
  id_user: string;
}

export interface ApiCreatedReview {
  id_review: string;
}

export interface ApiCreatedDailyReport {
  id_daily_report: string;
  total_expense?: Nullable<number>;
}

// Backend → domain mappers. Responses are not validated at runtime, so every
// mapper reads its input defensively: optional fields get a fallback, lists
// default to empty, numbers and dates are coerced. A response that is broken
// beyond that throws here and `createServerRpc` reports it as an unexpected
// failure.
import type {
  ApiAdminDashboard,
  ApiAdminProfile,
  ApiDailyReport,
  ApiDataResponse,
  ApiLogin,
  ApiManagedAccount,
  ApiPeriodicReports,
  ApiPublicProfile,
  ApiRegisteredUser,
  ApiReview,
  ApiReviewStatus,
  ApiSchoolProfile,
  ApiSppgDashboard,
  ApiSppgProfile,
  ApiSppgReview,
  ApiSppgSummary,
} from "./api";
import type {
  TAdminAccessDetail,
  TAdminActiveAccount,
  TAdminComplaint,
  TAdminComplaintStatus,
  TAdminDashboard,
  TAdminPendingAccount,
  TAdminProfile,
  TAuthRegistrationResult,
  TAuthSession,
  TNutritionalFacts,
  TPublicProfile,
  TPublicReview,
  TReviewSppgTarget,
  TSchoolProfile,
  TSppg,
  TSppgDashboard,
  TSppgPeriodicReport,
  TSppgProfile,
  TSppgReport,
  TSppgReportDetail,
  TSppgReview,
} from "./ui";

const DEFAULT_ATTACHMENT_URL = "https://placehold.co/1200x800?text=No+Image";
const DEFAULT_VENDOR_ADDRESS = "Alamat vendor belum tersedia";
const DEFAULT_MEAL_TIME = "Makan Siang";
const DEFAULT_ADMIN_ACCESS_DETAILS: TAdminAccessDetail[] = [
  { id: "manage-sppg", label: "Mengelola Vendor SPPG" },
  { id: "manage-accounts", label: "Mengelola Akun" },
  { id: "monitor-data", label: "Memantau Data" },
];

function toNumber(value: unknown, fallback = 0) {
  const number = typeof value === "number" ? value : Number(value);

  return Number.isFinite(number) ? number : fallback;
}

/** Invalid or missing dates fall back to now, since formatting an invalid
 * `Date` throws during render. */
function toDate(value: unknown) {
  const date = new Date(typeof value === "string" ? value : Number.NaN);

  return Number.isNaN(date.getTime()) ? new Date() : date;
}

function toList<T>(value: T[] | null | undefined): T[] {
  return Array.isArray(value) ? value : [];
}

function firstAttachmentUrl(
  attachments: Array<{ file_url: string }> | undefined,
  fallback = DEFAULT_ATTACHMENT_URL,
) {
  return toList(attachments)[0]?.file_url || fallback;
}

function sumPrices(budgets: ApiDailyReport["budgets"]) {
  return toList(budgets).reduce(
    (sum, item) => sum + toNumber(item.item_price),
    0,
  );
}

function createNutritionalFacts(dto: ApiDailyReport): TNutritionalFacts {
  return {
    calories: { inKcal: toNumber(dto.energy), inDciPercent: 0 },
    proteinGrams: { inGrams: toNumber(dto.protein), inDciPercent: 0 },
    carbGrams: { inGrams: toNumber(dto.carbohydrate), inDciPercent: 0 },
    fatGrams: { inGrams: toNumber(dto.fat), inDciPercent: 0 },
  };
}

function createSppgAuthor(dto: ApiDailyReport): TSppg {
  const id = String(dto.id_sppg);
  const name = dto.sppg?.sppg_name ?? "SPPG";

  return {
    id,
    role: "SPPG",
    username: name.toLowerCase().replace(/\s+/g, "-"),
    sppgId: id,
    sppgName: name,
    address: dto.sppg?.sppg_address ?? DEFAULT_VENDOR_ADDRESS,
  };
}

function mapReviewStatusToAdminComplaintStatus(
  status: ApiReviewStatus,
): TAdminComplaintStatus {
  switch (status) {
    case "INVESTIGASI":
      return "INVESTIGATING";
    case "SELESAI":
      return "RESOLVED";
    default:
      return "PENDING";
  }
}

export function mapAdminComplaintStatusToReviewStatus(
  status: TAdminComplaintStatus,
): ApiReviewStatus {
  switch (status) {
    case "INVESTIGATING":
      return "INVESTIGASI";
    case "RESOLVED":
      return "SELESAI";
    default:
      return "MENUNGGU";
  }
}

export function mapPublicReviewDtoToDomain(dto: ApiReview): TPublicReview {
  const sppgId = String(dto.id_sppg ?? "");
  const sppgName = dto.sppg?.sppg_name;
  const reporterName =
    !dto.is_anonymous && dto.school ? dto.school.school_name : "Anonim";

  return {
    id: String(dto.id_review),
    title: dto.title ?? "Laporan Masyarakat",
    imageUrl: firstAttachmentUrl(dto.attachments),
    postedAt: toDate(dto.createdAt),
    ratingScore: toNumber(dto.rating_score),
    reporterName,
    forSppg: {
      id: sppgId,
      username: sppgName ?? "sppg",
      sppgId,
      sppgName: sppgName ?? "SPPG",
    },
    content: dto.description ?? "",
  };
}

export function mapSppgReviewDtoToDomain(dto: ApiSppgReview): TSppgReview {
  return {
    id: String(dto.id_review),
    title: dto.title ?? "Laporan Masyarakat",
    imageUrl: firstAttachmentUrl(dto.attachments),
    postedAt: toDate(dto.createdAt),
    ratingScore: toNumber(dto.rating_score),
    reporterName: dto.pelapor ?? "Anonim",
    content: dto.description ?? "",
  };
}

export function mapAdminComplaintDtoToDomain(dto: ApiReview): TAdminComplaint {
  return {
    id: String(dto.id_review),
    authorName: dto.user?.username ?? "Anonim",
    description: dto.description ?? "Tidak ada detail keluhan.",
    title: dto.title ?? "Keluhan",
    vendorName:
      dto.sppg?.sppg_name ?? (dto.id_sppg ? `SPPG ${dto.id_sppg}` : "Vendor"),
    imageUrl: firstAttachmentUrl(dto.attachments, ""),
    status: mapReviewStatusToAdminComplaintStatus(dto.status_review),
  };
}

export function mapReviewSppgTargetDtoToDomain(
  dto: ApiSppgSummary,
): TReviewSppgTarget {
  return {
    id: String(dto.id_sppg),
    name: dto.sppg_name,
    address: dto.sppg_address ?? DEFAULT_VENDOR_ADDRESS,
  };
}

export function mapSppgReportDtoToDomain(dto: ApiDailyReport): TSppgReport {
  return {
    id: String(dto.id_daily_report),
    title: dto.menu_name,
    author: createSppgAuthor(dto),
    mealTime: dto.meal_time ?? DEFAULT_MEAL_TIME,
    imageUrl: firstAttachmentUrl(dto.attachments),
    postedAt: toDate(dto.date_report),
    nutritionalFacts: createNutritionalFacts(dto),
    content: dto.menu_description ?? "",
    status: "SUBMITTED",
  };
}

export function mapSppgReportDetailDtoToDomain(
  dto: ApiDailyReport,
  relatedReports: TSppgReport[],
): TSppgReportDetail {
  const id = String(dto.id_daily_report);

  return {
    ...mapSppgReportDtoToDomain(dto),
    budget: {
      id,
      items: toList(dto.budgets).map((item) => ({
        id: String(item.id_budget),
        name: item.item_name,
        price: toNumber(item.item_price),
      })),
      totalPrice: sumPrices(dto.budgets),
      attachments: toList(dto.attachments).map((attachment, index) => ({
        id: `${id}-${index + 1}`,
        label: `Lampiran ${index + 1}`,
        url: attachment.file_url,
        mimeType: attachment.file_type ?? "application/octet-stream",
      })),
    },
    relatedReports,
  };
}

export function mapSppgDashboardDtoToDomain(
  dto: ApiSppgDashboard,
): TSppgDashboard {
  const widgets = dto.widgets ?? {};
  const remainingBudget = toNumber(widgets.sisa_anggaran);

  return {
    sppgName: dto.sppg_name,
    statistics: {
      isDailyReportSubmitted: widgets.status_hari_ini === "SELESAI",
      weeklyCalories: {
        average: toNumber(widgets.rata_rata_kalori),
        percentFromLastWeek: 0,
      },
      budget: {
        monthly: {
          remaining: remainingBudget,
          status: remainingBudget > 0 ? "SAFE" : "RISKY",
        },
      },
      publicReviews: {
        total: toNumber(widgets.total_laporan_masyarakat),
      },
    },
    recentReports: toList(dto.riwayat_laporan).map((report) => ({
      id: String(report.id_daily_report),
      title: report.menu_name,
      postedAt: toDate(report.date_report),
      status: "SUBMITTED",
    })),
    publicReviews: toList(dto.laporan_masyarakat).map(
      mapPublicReviewDtoToDomain,
    ),
  };
}

export function mapSppgProfileDtoToDomain(dto: ApiSppgProfile): TSppgProfile {
  const address = dto.sppg_address ?? DEFAULT_VENDOR_ADDRESS;

  return {
    id: dto.id_user,
    role: "SPPG",
    username: dto.user?.username ?? "",
    sppgId: dto.id_sppg,
    sppgName: dto.sppg_name,
    address,
    description: "Deskripsi profil belum tersedia.",
    email: dto.user?.email ?? "",
    location: address,
    registrationCode: dto.user?.bgn_code ?? "-",
    accountStatus: dto.user?.account_status ?? "PENDING",
  };
}

export function mapPublicProfileDtoToDomain(
  dto: ApiPublicProfile,
  userId: string,
): TPublicProfile {
  return {
    id: userId,
    role: "PUBLIC",
    username: dto.username,
    displayName: dto.username,
    email: dto.email,
  };
}

export function mapAdminProfileDtoToDomain(
  dto: ApiAdminProfile,
  userId: string,
): TAdminProfile {
  return {
    id: userId,
    role: "ADMIN",
    username: dto.username,
    name: dto.name ?? dto.username,
    email: dto.email,
    accessDetails: DEFAULT_ADMIN_ACCESS_DETAILS,
  };
}

// FIXME: the school profile endpoint does not return the email, so it falls
// back to one derived from the username.
export function mapSchoolProfileDtoToDomain(
  dto: ApiSchoolProfile,
  username: string,
): TSchoolProfile {
  return {
    id: dto.id_user,
    role: "SCHOOL",
    username,
    schoolId: dto.id_school,
    schoolName: dto.school_name,
    address: dto.school_address ?? "",
    displayName: dto.school_name,
    email: `${username}@pagar.app`,
  };
}

export function mapActiveAccountDtoToDomain(
  dto: ApiManagedAccount,
): TAdminActiveAccount {
  return {
    id: dto.id_user,
    email: dto.email,
    username: dto.username,
    role: dto.role,
    createdAt: toDate(dto.createdAt),
  };
}

export function mapPendingAccountDtoToDomain(
  dto: ApiManagedAccount,
): TAdminPendingAccount {
  return {
    ...mapActiveAccountDtoToDomain(dto),
    registrationCode: dto.registration_code ?? null,
    bgnCode: dto.bgn_code ?? null,
  };
}

export function mapLoginDtoToDomain(dto: ApiLogin): TAuthSession {
  return {
    token: dto.token,
    user: {
      id: dto.user.id_user,
      role: dto.user.role,
      username: dto.user.username,
    },
  };
}

export function mapRegisterDtoToDomain(
  dto: ApiDataResponse<ApiRegisteredUser>,
): TAuthRegistrationResult {
  return {
    message: dto.message ?? "Pendaftaran berhasil.",
    user: {
      id: dto.data.id_user,
      role: dto.data.role,
      username: dto.data.username,
    },
  };
}

export function mapAdminDashboardDtoToDomain(
  dto: ApiAdminDashboard,
): TAdminDashboard {
  const statistics = dto.statistics ?? {};
  const warnings = toList(dto.vendor_warnings).map((warning, index) => ({
    id: String(index + 1),
    name: warning.nama_vendor,
    rating: toNumber(warning.rating),
    reportsCount: toNumber(warning.jumlah_laporan),
  }));
  const complaints = toList(dto.recent_complaints).map(
    mapAdminComplaintDtoToDomain,
  );

  return {
    statistics: {
      reports: { total: toNumber(statistics.totalReports) },
      sppg: { total: toNumber(statistics.totalSppg) },
      school: { total: toNumber(statistics.totalSchool) },
      public: { total: toNumber(statistics.totalPublic) },
      reviews: {
        school: 0,
        public: complaints.length,
        total: complaints.length,
      },
      sppgWarnings: {
        total: warnings.length,
        sppgs: warnings,
      },
    },
    complaints,
    warnings,
  };
}

/** Groups the reports of a period by month. */
export function mapPeriodicReportsDtoToDomain(
  dto: ApiPeriodicReports,
): TSppgPeriodicReport[] {
  const buckets = new Map<string, TSppgPeriodicReport>();
  const monthFormatter = new Intl.DateTimeFormat("id-ID", {
    month: "long",
    year: "numeric",
  });

  for (const report of toList(dto.reports)) {
    const date = toDate(report.date_report);
    const monthIndex = date.getMonth();
    const key = `${date.getFullYear()}-${monthIndex}`;
    const bucket = buckets.get(key) ?? {
      id: key,
      periode: monthFormatter.format(date),
      monthIndex,
      status: "VERIFIED",
      totalMeal: 0,
      totalBudget: 0,
    };

    bucket.totalMeal += toNumber(report.total_portion);
    bucket.totalBudget += sumPrices(report.budgets);
    buckets.set(key, bucket);
  }

  return Array.from(buckets.values()).sort(
    (left, right) => left.monthIndex - right.monthIndex,
  );
}

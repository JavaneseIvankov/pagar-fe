// Public entry point for RPCs. RPCs built with `createServerRpc` return their
// failures as data; the wrappers below turn them back into data or a thrown
// `ServerRpcCallError` with the original message, so hooks and server
// components can keep using plain async functions. Import those RPCs from
// here, never from their modules, or callers receive the raw result envelope.
import {
  createAdminManagedAccount as createAdminManagedAccountRpc,
  fetchAdminActiveAccounts as fetchAdminActiveAccountsRpc,
  fetchAdminPendingAccounts as fetchAdminPendingAccountsRpc,
  updateAdminAccountStatus as updateAdminAccountStatusRpc,
} from "./admin-accounts";
import {
  fetchAdminDashboard as fetchAdminDashboardRpc,
  fetchAdminDashboardReviews as fetchAdminDashboardReviewsRpc,
  updateAdminComplaintStatus as updateAdminComplaintStatusRpc,
} from "./admin-dashboard";
import { fetchSppgPeriodicReports as fetchSppgPeriodicReportsRpc } from "./periodic-reports";
import {
  fetchCurrentAdminProfile as fetchCurrentAdminProfileRpc,
  fetchCurrentProfile as fetchCurrentProfileRpc,
  fetchCurrentSppgProfile as fetchCurrentSppgProfileRpc,
  updateCurrentAdminProfile as updateCurrentAdminProfileRpc,
  updateCurrentSchoolProfile as updateCurrentSchoolProfileRpc,
  updateCurrentSppgProfile as updateCurrentSppgProfileRpc,
} from "./profile";
import {
  fetchPublicReviews as fetchPublicReviewsRpc,
  fetchSppgReportDetail as fetchSppgReportDetailRpc,
  fetchSppgReports as fetchSppgReportsRpc,
  fetchSppgReviews as fetchSppgReviewsRpc,
} from "./reports";
import {
  fetchCurrentReviewSubmissionContext as fetchCurrentReviewSubmissionContextRpc,
  submitCurrentRoleReview as submitCurrentRoleReviewRpc,
} from "./review-submission";
import { withUnwrappedResult } from "./server-rpc-result";
import { submitSppgDailyReport as submitSppgDailyReportRpc } from "./sppg-daily-report";
import { fetchSppgDashboard as fetchSppgDashboardRpc } from "./sppg-dashboard";

export const createAdminManagedAccount = withUnwrappedResult(
  createAdminManagedAccountRpc,
);
export const fetchAdminActiveAccounts = withUnwrappedResult(
  fetchAdminActiveAccountsRpc,
);
export const fetchAdminPendingAccounts = withUnwrappedResult(
  fetchAdminPendingAccountsRpc,
);
export const updateAdminAccountStatus = withUnwrappedResult(
  updateAdminAccountStatusRpc,
);

export const fetchAdminDashboard = withUnwrappedResult(fetchAdminDashboardRpc);
export const fetchAdminDashboardReviews = withUnwrappedResult(
  fetchAdminDashboardReviewsRpc,
);
export const updateAdminComplaintStatus = withUnwrappedResult(
  updateAdminComplaintStatusRpc,
);

export const fetchSppgPeriodicReports = withUnwrappedResult(
  fetchSppgPeriodicReportsRpc,
);

export const fetchCurrentAdminProfile = withUnwrappedResult(
  fetchCurrentAdminProfileRpc,
);
export const fetchCurrentProfile = withUnwrappedResult(fetchCurrentProfileRpc);
export const fetchCurrentSppgProfile = withUnwrappedResult(
  fetchCurrentSppgProfileRpc,
);
export const updateCurrentAdminProfile = withUnwrappedResult(
  updateCurrentAdminProfileRpc,
);
export const updateCurrentSchoolProfile = withUnwrappedResult(
  updateCurrentSchoolProfileRpc,
);
export const updateCurrentSppgProfile = withUnwrappedResult(
  updateCurrentSppgProfileRpc,
);

export const fetchPublicReviews = withUnwrappedResult(fetchPublicReviewsRpc);
export const fetchSppgReportDetail = withUnwrappedResult(
  fetchSppgReportDetailRpc,
);
export const fetchSppgReports = withUnwrappedResult(fetchSppgReportsRpc);
export const fetchSppgReviews = withUnwrappedResult(fetchSppgReviewsRpc);

export const fetchCurrentReviewSubmissionContext = withUnwrappedResult(
  fetchCurrentReviewSubmissionContextRpc,
);
export const submitCurrentRoleReview = withUnwrappedResult(
  submitCurrentRoleReviewRpc,
);

export const submitSppgDailyReport = withUnwrappedResult(
  submitSppgDailyReportRpc,
);

export const fetchSppgDashboard = withUnwrappedResult(fetchSppgDashboardRpc);

export type { FetchAdminDashboardReviewsParams } from "./admin-dashboard";
export type { PasswordRecoveryActionResult } from "./auth";
export {
  loginUser,
  logoutUser,
  registerUser,
  requestPasswordReset,
  resetPassword,
} from "./auth";
export type { FetchSppgPeriodicReportsParams } from "./periodic-reports";
export type {
  UpdateCurrentAdminProfileInput,
  UpdateCurrentSchoolProfileInput,
  UpdateCurrentSppgProfileInput,
} from "./profile";
export type {
  FetchReportListParams,
  FetchSppgReviewListParams,
} from "./reports";
export type {
  CurrentReviewSubmissionContext,
  SubmitCurrentRoleReviewResult,
} from "./review-submission";
export type { SubmitSppgDailyReportResult } from "./sppg-daily-report";
export {
  ServerRpcCallError,
  type ServerRpcResult,
} from "./server-rpc-result";

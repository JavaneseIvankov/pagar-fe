"use server";

import {
  type ApiAccountStatusUpdate,
  type ApiDataResponse,
  type ApiManagedAccount,
  type ApiPaginationMeta,
  mapActiveAccountDtoToDomain,
  mapPendingAccountDtoToDomain,
  type TAdminAccountDecision,
  type TAdminAccountStatusUpdateResult,
  type TAdminActiveAccount,
  type TAdminCreateManagedAccountInput,
  type TAdminPendingAccount,
  type TAuthRegistrationResult,
} from "@/types";
import { registerAccount } from "./register-account";
import { createServerRpc, type ServerRpcContext } from "./server-rpc";

const ACCOUNT_PAGE_SIZE = 100;

/** Account lists put their pagination at the top level of the response. */
type AccountListResponse = ApiDataResponse<ApiManagedAccount[]> &
  ApiPaginationMeta;

/**
 * The account management page filters and searches on the client, so it
 * needs every account, not the backend's default first page of 10.
 */
async function fetchAllAccounts(
  api: ServerRpcContext["api"],
  path: string,
): Promise<ApiManagedAccount[]> {
  const fetchPage = (page: number) =>
    api.get<AccountListResponse>(path, {
      query: { page, limit: ACCOUNT_PAGE_SIZE },
    });
  const firstPage = await fetchPage(1);
  const totalPages = Math.max(1, Number(firstPage.totalPages) || 1);
  const otherPages = await Promise.all(
    Array.from({ length: totalPages - 1 }, (_, index) => fetchPage(index + 2)),
  );

  return [firstPage, ...otherPages].flatMap((response) => response.data);
}

export const fetchAdminActiveAccounts = createServerRpc(
  "fetchAdminActiveAccounts",
  async ({ api }): Promise<TAdminActiveAccount[]> => {
    const accounts = await fetchAllAccounts(api, "/admin/accounts/active");

    return accounts.map(mapActiveAccountDtoToDomain);
  },
);

export const fetchAdminPendingAccounts = createServerRpc(
  "fetchAdminPendingAccounts",
  async ({ api }): Promise<TAdminPendingAccount[]> => {
    const accounts = await fetchAllAccounts(api, "/admin/accounts/pending");

    return accounts.map(mapPendingAccountDtoToDomain);
  },
);

export const updateAdminAccountStatus = createServerRpc(
  "updateAdminAccountStatus",
  async (
    { api },
    params: { idUser: string; status: TAdminAccountDecision },
  ): Promise<TAdminAccountStatusUpdateResult> => {
    const response = await api.patch<ApiDataResponse<ApiAccountStatusUpdate>>(
      `/admin/accounts/${encodeURIComponent(params.idUser)}/status`,
      { body: { status: params.status } },
    );

    return {
      accountStatus:
        response.data.account_status === "APPROVED" ? "APPROVED" : "REJECTED",
      id: response.data.id_user,
    };
  },
);

export const createAdminManagedAccount = createServerRpc(
  "createAdminManagedAccount",
  async (
    { api },
    input: TAdminCreateManagedAccountInput,
  ): Promise<TAuthRegistrationResult> => registerAccount(api, input),
);

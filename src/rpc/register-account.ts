import "server-only";

import type { ApiClient } from "@/lib/api";
import {
  type ApiDataResponse,
  type ApiRegisteredUser,
  mapRegisterDtoToDomain,
  type TAdminCreateManagedAccountInput,
  type TAuthRegistrationResult,
} from "@/types";

export type RegisterAccountInput =
  | TAdminCreateManagedAccountInput
  | {
      email: string;
      password: string;
      role: "PUBLIC";
      username: string;
    };

function toRegisterRequest(input: RegisterAccountInput) {
  const credentials = {
    email: input.email,
    password: input.password,
    username: input.username,
  };

  switch (input.role) {
    case "PUBLIC":
      return { path: "/auth/register/public", body: credentials };
    case "SCHOOL":
      return {
        path: "/auth/register/school",
        body: {
          ...credentials,
          registration_code: input.registrationCode || undefined,
          school_address: input.schoolAddress,
          school_name: input.schoolName,
        },
      };
    case "SPPG":
      return {
        path: "/auth/register/sppg",
        body: {
          ...credentials,
          bgn_code: input.bgnCode || undefined,
          sppg_address: input.sppgAddress,
          sppg_name: input.sppgName,
        },
      };
  }
}

/** Shared by self-registration and admin-created accounts. */
export async function registerAccount(
  api: ApiClient,
  input: RegisterAccountInput,
): Promise<TAuthRegistrationResult> {
  const { path, body } = toRegisterRequest(input);
  const response = await api.post<ApiDataResponse<ApiRegisteredUser>>(path, {
    auth: false,
    body,
  });

  return mapRegisterDtoToDomain(response);
}

"use server";

import { getAuthenticatedLandingPath } from "@/lib/auth/navigation";
import { getSafeReturnToPath } from "@/lib/auth/redirects";
import { clearAuthSession, setAuthSession } from "@/lib/auth/server";
import {
  type ApiDataResponse,
  type ApiLogin,
  type ApiMessageResponse,
  mapLoginDtoToDomain,
} from "@/types";
import { type RegisterAccountInput, registerAccount } from "./register-account";
import { createServerRpc } from "./server-rpc";

const LOGIN_PATH = "/auth/masuk";

export type AuthRedirectResult = {
  message: string;
  redirectTo: string;
};

export type LoginUserInput = {
  password: string;
  returnTo?: string;
  username: string;
};

export type ResetPasswordInput = {
  newPassword: string;
  token: string;
};

export type RegisterUserInput = RegisterAccountInput;

export const loginUser = createServerRpc(
  "loginUser",
  async ({ api }, input: LoginUserInput): Promise<AuthRedirectResult> => {
    const response = await api.post<ApiDataResponse<ApiLogin>>("/auth/login", {
      auth: false,
      body: { username: input.username, password: input.password },
    });
    const session = mapLoginDtoToDomain(response.data);

    await setAuthSession(session);

    return {
      message: response.message ?? "Berhasil masuk.",
      redirectTo:
        getSafeReturnToPath(input.returnTo) ??
        getAuthenticatedLandingPath(session.user.role),
    };
  },
);

export const registerUser = createServerRpc(
  "registerUser",
  async ({ api }, input: RegisterUserInput): Promise<AuthRedirectResult> => {
    const result = await registerAccount(api, input);

    return { message: result.message, redirectTo: LOGIN_PATH };
  },
);

export const requestPasswordReset = createServerRpc(
  "requestPasswordReset",
  async ({ api }, input: { email: string }): Promise<{ message: string }> => {
    const response = await api.post<ApiMessageResponse>(
      "/auth/forgot_password",
      { auth: false, body: { email: input.email } },
    );

    return {
      message:
        response.message ??
        "Jika email terdaftar, tautan reset kata sandi telah dikirim.",
    };
  },
);

export const resetPassword = createServerRpc(
  "resetPassword",
  async ({ api }, input: ResetPasswordInput): Promise<AuthRedirectResult> => {
    const response = await api.post<ApiMessageResponse>(
      `/auth/reset_password/${encodeURIComponent(input.token)}`,
      { auth: false, body: { newPassword: input.newPassword } },
    );

    return {
      message: response.message ?? "Kata sandi berhasil diperbarui.",
      redirectTo: LOGIN_PATH,
    };
  },
);

/** Only clears the session cookie; the backend keeps no session. */
export async function logoutUser() {
  await clearAuthSession();
}

"use server";

import { requireCurrentRole } from "@/lib/auth/server";
import {
  type ApiAdminProfile,
  type ApiDataResponse,
  type ApiMessageResponse,
  type ApiPublicProfile,
  type ApiSchoolProfile,
  type ApiSppgProfile,
  mapAdminProfileDtoToDomain,
  mapPublicProfileDtoToDomain,
  mapSchoolProfileDtoToDomain,
  mapSppgProfileDtoToDomain,
  type TAdminProfile,
  type TCurrentProfile,
  type TSppgProfile,
} from "@/types";
import { createServerRpc } from "./server-rpc";

export type UpdateCurrentSchoolProfileInput = {
  address: string;
  schoolName: string;
};

export type UpdateCurrentSppgProfileInput = {
  address: string;
  sppgName: string;
};

export type UpdateCurrentAdminProfileInput = {
  email: string;
  name: string;
  password?: string;
  username: string;
};

export const fetchCurrentProfile = createServerRpc(
  "fetchCurrentProfile",
  async ({ api }): Promise<TCurrentProfile> => {
    const session = await requireCurrentRole(
      ["PUBLIC", "SCHOOL"],
      "Profil saat ini hanya tersedia untuk publik dan sekolah.",
    );

    if (session.user.role === "SCHOOL") {
      const response =
        await api.get<ApiDataResponse<ApiSchoolProfile>>("/school/profile");

      return mapSchoolProfileDtoToDomain(response.data, session.user.username);
    }

    const response =
      await api.get<ApiDataResponse<ApiPublicProfile>>("/public/profile");

    return mapPublicProfileDtoToDomain(response.data, session.user.id);
  },
);

export const fetchCurrentSppgProfile = createServerRpc(
  "fetchCurrentSppgProfile",
  async ({ api }): Promise<TSppgProfile> => {
    const response =
      await api.get<ApiDataResponse<ApiSppgProfile>>("/sppg/profile");

    return mapSppgProfileDtoToDomain(response.data);
  },
);

export const fetchCurrentAdminProfile = createServerRpc(
  "fetchCurrentAdminProfile",
  async ({ api }): Promise<TAdminProfile> => {
    const session = await requireCurrentRole(
      ["ADMIN"],
      "Profil admin hanya tersedia untuk akun admin.",
    );
    const response =
      await api.get<ApiDataResponse<ApiAdminProfile>>("/admin/profile");

    return mapAdminProfileDtoToDomain(response.data, session.user.id);
  },
);

export const updateCurrentSchoolProfile = createServerRpc(
  "updateCurrentSchoolProfile",
  async (
    { api },
    input: UpdateCurrentSchoolProfileInput,
  ): Promise<TCurrentProfile> => {
    const session = await requireCurrentRole(
      ["SCHOOL"],
      "Pembaruan profil sekolah hanya tersedia untuk akun sekolah.",
    );
    const response = await api.put<ApiDataResponse<ApiSchoolProfile>>(
      "/school/profile",
      {
        body: {
          school_address: input.address,
          school_name: input.schoolName,
        },
      },
    );

    return mapSchoolProfileDtoToDomain(response.data, session.user.username);
  },
);

export const updateCurrentSppgProfile = createServerRpc(
  "updateCurrentSppgProfile",
  async (
    { api },
    input: UpdateCurrentSppgProfileInput,
  ): Promise<{ message: string }> => {
    await requireCurrentRole(
      ["SPPG"],
      "Pembaruan profil SPPG hanya tersedia untuk akun SPPG.",
    );
    const response = await api.put<ApiMessageResponse>("/sppg/profile", {
      body: {
        sppg_name: input.sppgName,
        sppg_address: input.address,
      },
    });

    return { message: response.message ?? "Profil SPPG berhasil diperbarui." };
  },
);

export const updateCurrentAdminProfile = createServerRpc(
  "updateCurrentAdminProfile",
  async (
    { api },
    input: UpdateCurrentAdminProfileInput,
  ): Promise<{ message: string }> => {
    await requireCurrentRole(
      ["ADMIN"],
      "Pembaruan profil admin hanya tersedia untuk akun admin.",
    );
    const response = await api.patch<ApiMessageResponse>(
      "/admin/accounts/profile",
      {
        body: {
          name: input.name,
          username: input.username,
          email: input.email,
          password: input.password || undefined,
        },
      },
    );

    return { message: response.message ?? "Profil admin berhasil diperbarui." };
  },
);

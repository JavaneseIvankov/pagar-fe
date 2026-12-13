"use server";

import {
  type ApiDataResponse,
  type ApiSppgDashboard,
  mapSppgDashboardDtoToDomain,
  type TSppgDashboard,
} from "@/types";
import { createServerRpc } from "./server-rpc";

export const fetchSppgDashboard = createServerRpc(
  "fetchSppgDashboard",
  async ({ api }): Promise<TSppgDashboard> => {
    const response =
      await api.get<ApiDataResponse<ApiSppgDashboard>>("/sppg/dashboard");

    return mapSppgDashboardDtoToDomain(response.data);
  },
);

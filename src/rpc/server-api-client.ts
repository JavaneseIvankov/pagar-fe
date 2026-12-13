import "server-only";

import { type ApiClient, createApiClient } from "@/lib/api";
import { getAuthToken } from "@/lib/auth/server";
import { env } from "@/lib/env/server";

let serverApiClient: ApiClient | null = null;

/** Logs one line per backend call: method, path, status and duration. */
const loggingFetch: typeof fetch = async (input, init) => {
  const startedAt = Date.now();
  const method = init?.method ?? "GET";
  const path = new URL(String(input)).pathname;

  try {
    const response = await fetch(input, init);

    console.log(
      `[api] ${method} ${path} ${response.status} ${Date.now() - startedAt}ms`,
    );

    return response;
  } catch (error) {
    console.error(`[api] ${method} ${path} failed`, error);
    throw error;
  }
};

export function getServerApiClient() {
  serverApiClient ??= createApiClient({
    baseUrl: env.PAGAR_API_BASE_URL,
    fetch: loggingFetch,
    getAuthToken,
  });

  return serverApiClient;
}

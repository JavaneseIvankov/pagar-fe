import "server-only";

import * as Sentry from "@sentry/nextjs";
import { unstable_rethrow } from "next/navigation";
import {
  API_REQUEST_FAILED_MESSAGE,
  type ApiClient,
  ApiClientError,
  ServerRpcCallError,
  type ServerRpcError,
  UserFacingError,
} from "@/lib/api";
import { getServerApiClient } from "./server-api-client";
import type { ServerRpcResult } from "./server-rpc-result";

export interface ServerRpcContext {
  api: ApiClient;
}

function reportUnexpectedRpcError(error: unknown, operation: string) {
  console.error(`[rpc] ${operation} failed`, error);
  Sentry.captureException(error, {
    tags: {
      boundary: "rpc",
      operation,
    },
  });
}

/**
 * Decides what the caller may see. Backend 4xx messages and `UserFacingError`
 * messages are meant for users. Anything else (5xx, network errors, response
 * shapes the mappers could not read, bugs) is reported and replaced with a
 * generic message.
 */
function toServerRpcError(error: unknown, operation: string): ServerRpcError {
  if (error instanceof ApiClientError && error.status < 500) {
    return {
      code: error.code,
      message: error.message,
      status: error.status,
    };
  }

  if (error instanceof ServerRpcCallError) {
    return { code: error.code, message: error.message, status: error.status };
  }

  if (error instanceof UserFacingError) {
    return { code: "request_failed", message: error.message };
  }

  reportUnexpectedRpcError(error, operation);

  return {
    code: "request_failed",
    message: API_REQUEST_FAILED_MESSAGE,
    status: error instanceof ApiClientError ? error.status : undefined,
  };
}

/**
 * Builds a server RPC that never throws to its caller (except for Next.js
 * control flow such as `redirect()`), so error messages survive production
 * Server Action serialization. Call it through `@/rpc`, which unwraps the
 * result back into data or a thrown error and handles expired sessions.
 */
export function createServerRpc<TArgs extends unknown[], TResult>(
  operation: string,
  handler: (context: ServerRpcContext, ...args: TArgs) => Promise<TResult>,
) {
  return async (...args: TArgs): Promise<ServerRpcResult<TResult>> => {
    try {
      return {
        ok: true,
        data: await handler({ api: getServerApiClient() }, ...args),
      };
    } catch (error) {
      // redirect(), notFound() and dynamic-rendering bailouts are control
      // flow for Next.js, not failures.
      unstable_rethrow(error);

      return { ok: false, error: toServerRpcError(error, operation) };
    }
  };
}

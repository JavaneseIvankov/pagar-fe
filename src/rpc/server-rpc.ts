import "server-only";

import * as Sentry from "@sentry/nextjs";
import { redirect, unstable_rethrow } from "next/navigation";
import type { z } from "zod/v3";
import {
  API_REQUEST_FAILED_MESSAGE,
  API_RESPONSE_INVALID_MESSAGE,
  AUTH_SESSION_EXPIRED_MESSAGE,
  type ApiClient,
  ApiClientError,
  parseWithMonitoring,
  UserFacingError,
} from "@/lib/api";
import { AUTH_SESSION_EXPIRED_PATH } from "@/lib/auth/redirects";
import { createServerApiClient } from "./server-api-client";
import type { ServerRpcError, ServerRpcResult } from "./server-rpc-result";

type ParseMetadata = Record<string, unknown>;

export interface ServerRpcContext {
  client: ApiClient;
  parse<TSchema extends z.ZodTypeAny>(
    schema: TSchema,
    payload: unknown,
    step: string,
    publicMessage?: string,
    metadata?: ParseMetadata,
  ): z.output<TSchema>;
}

export interface CreateServerRpcOptions {
  onAuthExpired?: "redirect" | "throw";
  operation: string;
  redirectTo?: string;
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
 * messages are meant for users; anything else (5xx, network, bugs) is logged
 * and replaced with a generic message.
 */
function toServerRpcError(error: unknown, operation: string): ServerRpcError {
  if (error instanceof ApiClientError) {
    if (error.code === "auth_expired") {
      return {
        code: "auth_expired",
        message: AUTH_SESSION_EXPIRED_MESSAGE,
        status: error.status,
      };
    }

    if (error.status < 500) {
      return {
        code: "request_failed",
        message: error.message,
        status: error.status,
      };
    }
  } else if (error instanceof UserFacingError) {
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
 * result back into data or a thrown error.
 */
export function createServerRpc<TArgs extends unknown[], TResult>(
  options: CreateServerRpcOptions,
  handler: (context: ServerRpcContext, ...args: TArgs) => Promise<TResult>,
) {
  return async (...args: TArgs): Promise<ServerRpcResult<TResult>> => {
    const context: ServerRpcContext = {
      client: createServerApiClient(),
      parse(schema, payload, step, publicMessage, metadata) {
        return parseWithMonitoring({
          schema,
          payload,
          operation: `rpc:${options.operation}:${step}`,
          publicMessage: publicMessage ?? API_RESPONSE_INVALID_MESSAGE,
          metadata,
        });
      },
    };

    try {
      return { ok: true, data: await handler(context, ...args) };
    } catch (error) {
      // redirect(), notFound() and dynamic-rendering bailouts are control
      // flow for Next.js, not failures.
      unstable_rethrow(error);

      if (
        options.onAuthExpired === "redirect" &&
        error instanceof ApiClientError &&
        error.code === "auth_expired"
      ) {
        redirect(options.redirectTo ?? AUTH_SESSION_EXPIRED_PATH);
      }

      return { ok: false, error: toServerRpcError(error, options.operation) };
    }
  };
}

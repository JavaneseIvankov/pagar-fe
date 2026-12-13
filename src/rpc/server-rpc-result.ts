import { redirect } from "next/navigation";
import { AUTH_SESSION_EXPIRED_PATH } from "@/lib/auth/redirects";

export type ServerRpcErrorCode = "auth_expired" | "request_failed";

export interface ServerRpcError {
  code: ServerRpcErrorCode;
  message: string;
  status?: number;
}

/**
 * What a server RPC returns. Failures travel as data because Next.js replaces
 * the message of anything thrown out of a Server Action in production builds.
 */
export type ServerRpcResult<TResult> =
  | { ok: true; data: TResult }
  | { ok: false; error: ServerRpcError };

/** A failed server RPC, rebuilt on the caller's side with its real message. */
export class ServerRpcCallError extends Error {
  readonly code: ServerRpcErrorCode;
  readonly status?: number;

  constructor(error: ServerRpcError) {
    super(error.message);
    this.name = "ServerRpcCallError";
    this.code = error.code;
    this.status = error.status;
  }
}

export function unwrapServerRpcResult<TResult>(
  result: ServerRpcResult<TResult>,
): TResult {
  if (result.ok) {
    return result.data;
  }

  throw new ServerRpcCallError(result.error);
}

/**
 * Wraps a server RPC so callers get its data, or a thrown
 * `ServerRpcCallError` carrying the original message.
 *
 * Expired sessions must end at `AUTH_SESSION_EXPIRED_PATH`, the route that
 * clears the httpOnly session cookie. On the server (a server component or
 * route handler calling the RPC directly) that is a plain redirect. In the
 * browser the error is thrown and `handleClientApiError` navigates there,
 * because a `redirect()` issued inside a Server Action cannot be followed to
 * a route handler.
 */
export function withUnwrappedResult<TArgs extends unknown[], TResult>(
  rpc: (...args: TArgs) => Promise<ServerRpcResult<TResult>>,
) {
  return async (...args: TArgs): Promise<TResult> => {
    const result = await rpc(...args);

    if (
      !result.ok &&
      result.error.code === "auth_expired" &&
      typeof window === "undefined"
    ) {
      redirect(AUTH_SESSION_EXPIRED_PATH);
    }

    return unwrapServerRpcResult(result);
  };
}

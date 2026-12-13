import { redirect } from "next/navigation";
import { ServerRpcCallError, type ServerRpcError } from "@/lib/api/errors";
import { AUTH_SESSION_EXPIRED_PATH } from "@/lib/auth/redirects";

/**
 * What a server RPC returns. Failures travel as data because Next.js replaces
 * the message of anything thrown out of a Server Action in production builds.
 */
export type ServerRpcResult<TResult> =
  | { ok: true; data: TResult }
  | { ok: false; error: ServerRpcError };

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

    if (result.ok) {
      return result.data;
    }

    if (result.error.code === "auth_expired" && typeof window === "undefined") {
      redirect(AUTH_SESSION_EXPIRED_PATH);
    }

    throw new ServerRpcCallError(result.error);
  };
}

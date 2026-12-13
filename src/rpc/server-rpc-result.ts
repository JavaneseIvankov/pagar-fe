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
 */
export function withUnwrappedResult<TArgs extends unknown[], TResult>(
  rpc: (...args: TArgs) => Promise<ServerRpcResult<TResult>>,
) {
  return async (...args: TArgs): Promise<TResult> =>
    unwrapServerRpcResult(await rpc(...args));
}

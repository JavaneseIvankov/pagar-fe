/**
 * An error whose message is written for end users and is safe to show as-is.
 *
 * Server RPCs forward these messages to the caller. Any other unexpected error
 * is replaced with a generic message so internals never reach the UI.
 */
export class UserFacingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UserFacingError";
  }
}

export type ServerRpcErrorCode = "auth_expired" | "request_failed";

/** A server RPC failure, in the serializable form it crosses the wire in. */
export interface ServerRpcError {
  code: ServerRpcErrorCode;
  message: string;
  status?: number;
}

/**
 * A failed server RPC, rebuilt on the caller's side. Its message was already
 * vetted by `createServerRpc`, so it is safe to show.
 */
export class ServerRpcCallError extends UserFacingError {
  readonly code: ServerRpcErrorCode;
  readonly status?: number;

  constructor(error: ServerRpcError) {
    super(error.message);
    this.name = "ServerRpcCallError";
    this.code = error.code;
    this.status = error.status;
  }
}

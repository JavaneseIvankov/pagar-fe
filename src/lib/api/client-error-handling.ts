"use client";

import {
  AUTH_SESSION_EXPIRED_PATH,
  LOGIN_RETURN_TO_PARAM,
} from "@/lib/auth/redirects";
import { API_REQUEST_FAILED_MESSAGE } from "./error-messages";
import { ServerRpcCallError, UserFacingError } from "./errors";

let authExpiryRedirectInFlight = false;

export function isAuthSessionExpiredError(error: unknown) {
  return error instanceof ServerRpcCallError && error.code === "auth_expired";
}

/**
 * Failures that will fail the same way on retry: an expired session, or a
 * 4xx the backend answered on purpose.
 */
export function isPermanentRpcError(error: unknown) {
  return (
    error instanceof ServerRpcCallError &&
    (error.code === "auth_expired" ||
      (error.status !== undefined && error.status < 500))
  );
}

/** The message to show for a failed call; never leaks internals. */
export function getErrorMessage(error: unknown) {
  return error instanceof UserFacingError && error.message
    ? error.message
    : API_REQUEST_FAILED_MESSAGE;
}

/**
 * Sends an expired session to the route that clears it. Returns whether the
 * error was handled here.
 */
export function handleClientApiError(
  error: unknown,
  options?: {
    notify?: (message: string) => void;
    onAuthExpired?: () => void;
  },
) {
  if (!isAuthSessionExpiredError(error)) {
    return false;
  }

  if (authExpiryRedirectInFlight) {
    return true;
  }

  authExpiryRedirectInFlight = true;
  options?.notify?.(getErrorMessage(error));
  options?.onAuthExpired?.();

  // The session cookie is httpOnly, so only the server can clear it. Going
  // straight to the login page would leave the stale cookie in place and the
  // proxy would bounce the user back as if still signed in.
  const returnTo = `${window.location.pathname}${window.location.search}`;
  const sessionExpiredUrl = new URL(
    AUTH_SESSION_EXPIRED_PATH,
    window.location.origin,
  );

  sessionExpiredUrl.searchParams.set(LOGIN_RETURN_TO_PARAM, returnTo);
  window.location.assign(sessionExpiredUrl.toString());

  return true;
}

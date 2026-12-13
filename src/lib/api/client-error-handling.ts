"use client";

import {
  AUTH_SESSION_EXPIRED_PATH,
  LOGIN_RETURN_TO_PARAM,
} from "@/lib/auth/redirects";
import { AUTH_SESSION_EXPIRED_MESSAGE } from "./error-messages";

let authExpiryRedirectInFlight = false;

export function isAuthSessionExpiredError(error: unknown) {
  return (
    error instanceof Error && error.message === AUTH_SESSION_EXPIRED_MESSAGE
  );
}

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
  options?.notify?.(AUTH_SESSION_EXPIRED_MESSAGE);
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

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

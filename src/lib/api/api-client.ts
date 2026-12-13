import {
  API_REQUEST_FAILED_MESSAGE,
  AUTH_SESSION_EXPIRED_MESSAGE,
} from "./error-messages";

type MaybePromise<T> = T | Promise<T>;

const API_PREFIX = "/pagar/v1";
const EXPIRED_TOKEN_MESSAGE = "Invalid or expired token.";

export type ApiQuery = Record<
  string,
  boolean | null | number | string | undefined
>;

export interface ApiRequestOptions {
  /**
   * Send the session token. On by default; the public auth endpoints turn it
   * off so a 401 there (wrong password) is not mistaken for an expired
   * session.
   */
  auth?: boolean;
  /** JSON body. */
  body?: unknown;
  /** Multipart body. Takes precedence over `body`. */
  form?: FormData;
  query?: ApiQuery;
  signal?: AbortSignal;
}

export type ApiReadOptions = Omit<ApiRequestOptions, "body" | "form">;

export type ApiClientErrorCode = "auth_expired" | "request_failed";

/** The backend answered with a non-2xx status. */
export class ApiClientError extends Error {
  readonly code: ApiClientErrorCode;
  readonly path: string;
  readonly payload: unknown;
  readonly status: number;

  constructor(
    message: string,
    options: {
      code: ApiClientErrorCode;
      path: string;
      payload: unknown;
      status: number;
    },
  ) {
    super(message);
    this.name = "ApiClientError";
    this.code = options.code;
    this.path = options.path;
    this.payload = options.payload;
    this.status = options.status;
  }
}

/**
 * The backend answered 2xx with a body we cannot use (empty, not JSON, not an
 * object). Treated as an unexpected failure: logged, never shown verbatim.
 */
export class ApiResponseError extends Error {
  readonly path: string;
  readonly status: number;

  constructor(path: string, status: number) {
    super(`Unexpected response body from ${path} (status ${status}).`);
    this.name = "ApiResponseError";
    this.path = path;
    this.status = status;
  }
}

export interface ApiDownload {
  blob: Blob;
  contentType: null | string;
  filename: null | string;
}

export interface CreateApiClientOptions {
  baseUrl: string;
  fetch?: typeof fetch;
  getAuthToken?: () => MaybePromise<null | string | undefined>;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function buildUrl(baseUrl: string, path: string, query?: ApiQuery) {
  const url = new URL(`${baseUrl}${API_PREFIX}${path}`);

  for (const [key, value] of Object.entries(query ?? {})) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  return url;
}

async function readPayload(response: Response): Promise<unknown> {
  const text = await response.text();

  if (!text) {
    return undefined;
  }

  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Picks the message to show for a failed request. Validation failures carry
 * the useful text in `errors: [{ field: message }]`, not in `message`.
 */
function getFailureMessage(payload: unknown) {
  if (!isRecord(payload)) {
    return API_REQUEST_FAILED_MESSAGE;
  }

  if (Array.isArray(payload.errors)) {
    const [firstError] = payload.errors;
    const fieldMessage = isRecord(firstError)
      ? Object.values(firstError).find((value) => typeof value === "string")
      : firstError;

    if (typeof fieldMessage === "string" && fieldMessage.trim()) {
      return fieldMessage;
    }
  }

  return typeof payload.message === "string" && payload.message.trim()
    ? payload.message
    : API_REQUEST_FAILED_MESSAGE;
}

function isExpiredSession(status: number, payload: unknown) {
  return (
    status === 401 ||
    (status === 403 &&
      isRecord(payload) &&
      payload.message === EXPIRED_TOKEN_MESSAGE)
  );
}

function parseFilename(contentDisposition: null | string) {
  if (!contentDisposition) {
    return null;
  }

  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(contentDisposition);

  if (utf8Match) {
    return decodeURIComponent(utf8Match[1]);
  }

  return /filename="?([^";]+)"?/i.exec(contentDisposition)?.[1] ?? null;
}

/**
 * Thin fetch wrapper for the Pagar backend. Responses are typed, not
 * validated: mappers in `@/types` read them defensively, and anything that
 * still breaks is caught and reported by `createServerRpc`.
 */
export function createApiClient(options: CreateApiClientOptions) {
  const baseUrl = options.baseUrl.trim().replace(/\/+$/, "");
  const fetchImpl = options.fetch ?? globalThis.fetch;

  if (!baseUrl) {
    throw new Error("createApiClient requires a non-empty `baseUrl`.");
  }

  async function send(method: string, path: string, init: ApiRequestOptions) {
    const headers: Record<string, string> = {};
    let body: BodyInit | undefined;

    if (init.auth !== false) {
      const token = await options.getAuthToken?.();

      if (token) {
        headers.authorization = `Bearer ${token}`;
      }
    }

    if (init.form) {
      body = init.form;
    } else if (init.body !== undefined) {
      headers["content-type"] = "application/json";
      body = JSON.stringify(init.body);
    }

    const response = await fetchImpl(buildUrl(baseUrl, path, init.query), {
      method,
      headers,
      body,
      signal: init.signal,
    });

    if (!response.ok) {
      const payload = await readPayload(response);
      const authExpired =
        Boolean(headers.authorization) &&
        isExpiredSession(response.status, payload);

      throw new ApiClientError(
        authExpired ? AUTH_SESSION_EXPIRED_MESSAGE : getFailureMessage(payload),
        {
          code: authExpired ? "auth_expired" : "request_failed",
          path,
          payload,
          status: response.status,
        },
      );
    }

    return response;
  }

  async function requestJson<T>(
    method: string,
    path: string,
    init: ApiRequestOptions = {},
  ): Promise<T> {
    const response = await send(method, path, init);
    const payload = await readPayload(response);

    if (!isRecord(payload)) {
      throw new ApiResponseError(path, response.status);
    }

    return payload as T;
  }

  return {
    get: <T>(path: string, init?: ApiReadOptions) =>
      requestJson<T>("GET", path, init),
    post: <T>(path: string, init?: ApiRequestOptions) =>
      requestJson<T>("POST", path, init),
    put: <T>(path: string, init?: ApiRequestOptions) =>
      requestJson<T>("PUT", path, init),
    patch: <T>(path: string, init?: ApiRequestOptions) =>
      requestJson<T>("PATCH", path, init),
    async download(path: string, init?: ApiReadOptions): Promise<ApiDownload> {
      const response = await send("GET", path, init ?? {});

      return {
        blob: await response.blob(),
        contentType: response.headers.get("content-type"),
        filename: parseFilename(response.headers.get("content-disposition")),
      };
    },
  };
}

export type ApiClient = ReturnType<typeof createApiClient>;

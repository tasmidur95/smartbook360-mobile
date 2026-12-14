import { ApiError, type ProblemDetails } from "./api-error";
import type { HttpClient, Page, PageMeta } from "./http-client";
import { Endpoints } from "../config/endpoints";

/** Where the bearer token comes from. */
export interface AccessTokenSource {
  current(): string | null;
}

/** Asks for a new access token (the session service); returns false when the session is over. */
export type SessionRefresher = () => Promise<boolean>;

export interface FetchHttpClientOptions {
  tokens: AccessTokenSource;
  refresh: SessionRefresher;
  /** Called when a request is rejected as unauthenticated and the session could not be renewed. */
  onSessionLost?: () => void;
  networkMessage?: () => string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

interface Envelope<T> {
  data: T;
  meta?: PageMeta | null;
}

/**
 * HttpClient over fetch. Sends the bearer token and the httpOnly refresh cookie, renews an expired token once (shared by concurrent
 * callers) and retries, and treats a plain-text 5xx from the proxy in front of the API as "no connection".
 */
export class FetchHttpClient implements HttpClient {
  constructor(private readonly options: FetchHttpClientOptions) {}

  async get<T>(path: string, signal?: AbortSignal): Promise<T> {
    return (await this.envelope<T>("GET", path, { signal })).data;
  }

  async getPage<T>(path: string, signal?: AbortSignal): Promise<Page<T>> {
    const e = await this.envelope<T[]>("GET", path, { signal });
    return { items: e.data ?? [], meta: e.meta ?? { page: 1, pageSize: 0, totalCount: 0, totalPages: 1 } };
  }

  async post<T>(path: string, body: unknown = {}, idempotencyKey?: string): Promise<T> {
    return (await this.envelope<T>("POST", path, { body, idempotencyKey })).data;
  }

  private async envelope<T>(method: string, path: string, init: { body?: unknown; signal?: AbortSignal; idempotencyKey?: string }): Promise<Envelope<T>> {
    let response = await this.send(method, path, init);
    if (response.status === 401 && !path.startsWith(Endpoints.authPrefix)) {
      if (await this.options.refresh()) response = await this.send(method, path, init);
    }
    const text = await response.text();
    const json = parse(text);
    if (!response.ok) {
      if (response.status === 401) this.options.onSessionLost?.();
      throw new ApiError(response.status, (json ?? null) as ProblemDetails | null);
    }
    return (json ?? { data: undefined }) as Envelope<T>;
  }

  private async send(method: string, path: string, init: { body?: unknown; signal?: AbortSignal; idempotencyKey?: string }): Promise<Response> {
    const headers: Record<string, string> = { Accept: "application/json" };
    if (init.body !== undefined) headers["Content-Type"] = "application/json";
    if (init.idempotencyKey) headers["Idempotency-Key"] = init.idempotencyKey;
    // The server words its refusals (e.g. "not enough money in your Nagad account") in the language the person reads the app in.
    headers["Accept-Language"] = readLanguage();
    const token = this.options.tokens.current();
    if (token) headers.Authorization = `Bearer ${token}`;
    let response: Response;
    const timeoutMs = this.options.timeoutMs ?? 20_000;
    const ctrl = new AbortController();
    let timedOut = false;
    const onCallerAbort = () => ctrl.abort(init.signal?.reason);
    if (init.signal?.aborted) ctrl.abort(init.signal.reason);
    else init.signal?.addEventListener("abort", onCallerAbort, { once: true });
    const timer = timeoutMs > 0 ? setTimeout(() => { timedOut = true; ctrl.abort(); }, timeoutMs) : null;
    try {
      response = await (this.options.fetchImpl ?? fetch)(path, {
        method,
        headers,
        body: init.body === undefined ? undefined : JSON.stringify(init.body),
        signal: ctrl.signal,
        credentials: "include",
      });
    } catch (cause) {
      if (!timedOut && (init.signal?.aborted || (cause instanceof DOMException && cause.name === "AbortError"))) throw cause;
      throw new ApiError(0, null, true, this.options.networkMessage?.());
    } finally {
      if (timer) clearTimeout(timer);
      init.signal?.removeEventListener("abort", onCallerAbort);
    }
    if (isUnreachable(response)) throw new ApiError(response.status, null, true, this.options.networkMessage?.());
    return response;
  }
}

/** A 5xx without the API's JSON body came from the proxy in front of it: the request never reached the API. */
export function isUnreachable(response: Pick<Response, "status" | "headers">): boolean {
  if (![500, 502, 503, 504].includes(response.status)) return false;
  return !(response.headers.get("content-type") ?? "").includes("json");
}

function parse(text: string): unknown {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/** The app language (Bangla unless the person chose English), kept in the same place the language switch writes it. */
function readLanguage(): "bn" | "en" {
  try {
    return typeof localStorage !== "undefined" && localStorage.getItem("sb2.lang") === "en" ? "en" : "bn";
  } catch {
    return "bn";
  }
}

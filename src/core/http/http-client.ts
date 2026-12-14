export interface PageMeta {
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface Page<T> {
  items: T[];
  meta: PageMeta;
}

/**
 * What the data layer needs from the network: enveloped JSON calls that return `data` or throw an ApiError.
 * Repositories depend on this interface, never on `fetch`, so they can be tested with a fake.
 */
export interface HttpClient {
  get<T>(path: string, signal?: AbortSignal): Promise<T>;
  getPage<T>(path: string, signal?: AbortSignal): Promise<Page<T>>;
  /** `idempotencyKey` is required by financial POSTs: reuse it when retrying so the server books them once. */
  post<T>(path: string, body?: unknown, idempotencyKey?: string): Promise<T>;
}

import { isApiError } from "./api-error";
import type { HttpClient } from "./http-client";
import { listQuery, type ListParams } from "./query";

/** Reads a list endpoint page by page (up to `maxPages`), 100 rows at a time. */
export async function listAll<T>(http: HttpClient, path: string, params: ListParams = {}, maxPages = 5): Promise<T[]> {
  const out: T[] = [];
  let page = 1;
  let totalPages = 1;
  while (page <= Math.min(totalPages, maxPages)) {
    const result = await http.getPage<T>(path + listQuery({ pageSize: 100, ...params, page }));
    out.push(...result.items);
    totalPages = result.meta.totalPages || 1;
    page++;
  }
  return out;
}

/** For `.catch`: data the person may not see counts as `fallback`; every other failure (no connection, server error) stays a failure. */
export const ifForbidden =
  <T>(fallback: T) =>
  (e: unknown): T => {
    if (isApiError(e) && e.status === 403) return fallback;
    throw e;
  };

export async function listPage<T>(http: HttpClient, path: string, params: ListParams = {}): Promise<T[]> {
  return (await http.getPage<T>(path + listQuery(params))).items;
}

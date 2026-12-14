export type FilterOp = "eq" | "ne" | "gt" | "gte" | "lt" | "lte" | "contains";
export type Filter = readonly [field: string, op: FilterOp, value: string | number | boolean];

export interface ListParams {
  page?: number;
  pageSize?: number;
  search?: string;
  filters?: Filter[];
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

/** The backend list contract: search, repeatable `filter=field:op:value`, sorting and paging. */
export function listQuery(params: ListParams = {}): string {
  const q = new URLSearchParams();
  q.set("page", String(params.page ?? 1));
  q.set("pageSize", String(params.pageSize ?? 30));
  const search = params.search?.trim();
  if (search) q.set("search", search);
  for (const [field, op, value] of params.filters ?? []) q.append("filter", `${field}:${op}:${value}`);
  if (params.sortBy) {
    q.set("sortBy", params.sortBy);
    q.set("sortDirection", params.sortDirection ?? "asc");
  }
  return `?${q.toString()}`;
}

import { describe, expect, it, vi } from "vitest";
import { ApiError } from "./api-error";
import { FetchHttpClient, isUnreachable } from "./fetch-http-client";
import { listQuery } from "./query";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });

describe("listQuery", () => {
  it("builds search, repeated filters and sorting", () => {
    const q = new URLSearchParams(listQuery({ page: 2, pageSize: 10, search: " cam ", filters: [["status", "eq", "posted"], ["date", "gte", "2026-01-01"]], sortBy: "date", sortDirection: "desc" }));
    expect(q.get("page")).toBe("2");
    expect(q.get("search")).toBe("cam");
    expect(q.getAll("filter")).toEqual(["status:eq:posted", "date:gte:2026-01-01"]);
    expect(q.get("sortDirection")).toBe("desc");
  });
});

describe("FetchHttpClient", () => {
  it("sends the bearer token and idempotency key and unwraps data", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(200, { data: { ok: 1 } }));
    const http = new FetchHttpClient({ tokens: { current: () => "tok" }, refresh: async () => false, fetchImpl });
    expect(await http.post("/api/v1/x", { a: 1 }, "key-1")).toEqual({ ok: 1 });
    const init = fetchImpl.mock.calls[0][1];
    expect(init.headers.Authorization).toBe("Bearer tok");
    expect(init.headers["Idempotency-Key"]).toBe("key-1");
  });

  it("renews the session once on 401 and retries", async () => {
    const fetchImpl = vi.fn().mockResolvedValueOnce(json(401, {})).mockResolvedValueOnce(json(200, { data: 5 }));
    const refresh = vi.fn().mockResolvedValue(true);
    const http = new FetchHttpClient({ tokens: { current: () => "t" }, refresh, fetchImpl });
    expect(await http.get("/api/v1/x")).toBe(5);
    expect(refresh).toHaveBeenCalledTimes(1);
  });

  it("does not try to renew the session for auth endpoints", async () => {
    const fetchImpl = vi.fn().mockResolvedValue(json(401, { title: "Bad credentials" }));
    const refresh = vi.fn();
    const http = new FetchHttpClient({ tokens: { current: () => null }, refresh, fetchImpl });
    await expect(http.post("/api/v1/auth/login", {})).rejects.toThrow("Bad credentials");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("reports an unreachable API as a network error", async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new TypeError("failed"));
    const http = new FetchHttpClient({ tokens: { current: () => null }, refresh: async () => false, fetchImpl, networkMessage: () => "offline" });
    const err = (await http.get("/api/v1/x").catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.network).toBe(true);
    expect(err.message).toBe("offline");
  });

  it("treats a plain-text 502 as no connection but a JSON 503 as an API answer", () => {
    expect(isUnreachable(new Response("x", { status: 502 }))).toBe(true);
    expect(isUnreachable(json(503, {}))).toBe(false);
  });

  it("times out stalled requests as a network error", async () => {
    const fetchImpl = vi.fn((_path: RequestInfo | URL, init?: RequestInit) =>
      new Promise<Response>((_resolve, reject) => {
        init?.signal?.addEventListener("abort", () => reject(new DOMException("Aborted", "AbortError")));
      }),
    );
    const http = new FetchHttpClient({ tokens: { current: () => null }, refresh: async () => false, fetchImpl, timeoutMs: 15, networkMessage: () => "timeout" });
    const err = (await http.get("/api/v1/x").catch((e) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.network).toBe(true);
    expect(err.message).toBe("timeout");
  });
});

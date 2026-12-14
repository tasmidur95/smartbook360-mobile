/** RFC 7807 error body, plus the extensions the API adds. */
export interface ProblemDetails {
  title?: string;
  status?: number;
  detail?: string | null;
  code?: string;
  errors?: Record<string, string[]>;
}

/** An error from the API, or from not reaching it (`network`). `message` is safe to show the user as it is. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly problem: ProblemDetails | null,
    readonly network = false,
    fallbackMessage = "",
  ) {
    super(ApiError.describe(status, problem, network, fallbackMessage));
    this.name = "ApiError";
  }

  static describe(status: number, problem: ProblemDetails | null, network: boolean, fallback: string): string {
    if (network) return fallback || "Can't reach the server.";
    const firstField = problem?.errors ? Object.values(problem.errors)[0]?.[0] : undefined;
    return firstField ?? problem?.detail ?? problem?.title ?? `HTTP ${status}`;
  }
}

export const isApiError = (e: unknown): e is ApiError => e instanceof ApiError;
export const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

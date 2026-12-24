import { Endpoints } from "../config/endpoints";
import { isApiError } from "../http/api-error";
import type { HttpClient } from "../http/http-client";
import type { InMemoryAccessTokenStore } from "./access-token-store";
import type { AuthSession, LoginResponse, Me } from "./session";

/** Sign-in, silent renewal (httpOnly refresh cookie), sign-out and the signed-in profile. */
export class AuthService {
  private inflight: Promise<AuthSession | null> | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private failure: unknown = null;

  constructor(
    private readonly http: HttpClient,
    private readonly tokens: InMemoryAccessTokenStore,
  ) {}

  /** Tenant-less sign-in; the caller picks a business when `tenantSelectionRequired` and calls again with its id. */
  async login(email: string, password: string, tenantId?: string): Promise<LoginResponse> {
    const result = await this.http.post<LoginResponse>(Endpoints.auth.login, { email, password, tenantId: tenantId ?? null });
    if (result.session) this.begin(result.session);
    return result;
  }

  /** Exchanges the refresh cookie for a new access token. Refresh tokens are single-use, so concurrent calls share one request. */
  refresh = (): Promise<AuthSession | null> => {
    this.inflight ??= this.http
      .post<AuthSession>(Endpoints.auth.refresh, {})
      .then((s) => {
        this.failure = null;
        this.begin(s);
        return s;
      })
      .catch((e) => {
        this.failure = e;
        return null;
      })
      .finally(() => {
        this.inflight = null;
      });
    return this.inflight;
  };

  /** The last renewal failed because the server couldn't be reached: the session may well still be good. */
  get unreachable(): boolean {
    return isApiError(this.failure) && this.failure.network;
  }

  /** For the http client: false when the session is over; throws when that can't be known because there is no connection. */
  renew = async (): Promise<boolean> => {
    if (await this.refresh()) return true;
    if (this.unreachable) throw this.failure;
    return false;
  };

  me(): Promise<Me> {
    return this.http.get<Me>(Endpoints.auth.me);
  }

  async logout(): Promise<void> {
    try {
      await this.http.post(Endpoints.auth.logout, {});
    } catch {
      // Signing out locally is what matters.
    }
    this.end();
  }

  end() {
    if (this.timer) clearTimeout(this.timer);
    this.tokens.set(null);
  }

  private begin(session: AuthSession) {
    this.tokens.set(session.accessToken);
    if (this.timer) clearTimeout(this.timer);
    const delay = new Date(session.accessTokenExpiresAt).getTime() - Date.now() - 60_000;
    this.timer = setTimeout(() => void this.refresh(), Math.max(delay, 5_000));
  }
}

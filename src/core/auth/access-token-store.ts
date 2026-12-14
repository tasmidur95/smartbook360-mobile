import type { AccessTokenSource } from "../http/fetch-http-client";

/** The access token lives in memory only, never in localStorage. */
export class InMemoryAccessTokenStore implements AccessTokenSource {
  private token: string | null = null;
  current() {
    return this.token;
  }
  set(token: string | null) {
    this.token = token;
  }
}

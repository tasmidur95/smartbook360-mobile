/**
 * The path this app is served under: "/mobile-v2" when the web app proxies it (one public address for everything), "" when it has
 * its own address. Fixed at build time (NEXT_PUBLIC_BASE_PATH). next/link and the router add it by themselves; plain file URLs
 * (icons, the service worker, the manifest) need it added by hand. API calls stay at /api/v1: the refresh cookie is scoped to that path.
 */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const withBase = (path: string): string => `${BASE_PATH}${path}`;

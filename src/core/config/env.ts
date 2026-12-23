/**
 * Public, build-time configuration (NEXT_PUBLIC_* values are inlined into the browser bundle: never secrets).
 * Demo sign-ins are on in development and off in production unless NEXT_PUBLIC_DEMO_LOGIN is "true" (same rule as smart-book360-mobile).
 */
export const env = {
  demoLogin: (process.env.NEXT_PUBLIC_DEMO_LOGIN || (process.env.NODE_ENV === "production" ? "false" : "true")) === "true",
  /** Domain of the demo sign-in emails; must match the API's SEED_EMAIL_DOMAIN (this is its default). */
  demoEmailDomain: process.env.NEXT_PUBLIC_DEMO_EMAIL_DOMAIN || "demo.smartbook360.test",
} as const;

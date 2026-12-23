# syntax=docker/dockerfile:1
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS build
WORKDIR /app
# The base path and the /api/v1 rewrite target are read at build time.
# "/mobile-v2" when the web app proxies this app; empty when it has its own address.
ARG NEXT_PUBLIC_BASE_PATH=
# "true" shows the one-click demo users on the sign-in page (off by default in production builds).
ARG NEXT_PUBLIC_DEMO_LOGIN=
# Domain of those demo users; must match the API's SEED_EMAIL_DOMAIN. Empty: demo.smartbook360.test.
ARG NEXT_PUBLIC_DEMO_EMAIL_DOMAIN=
ARG INTERNAL_API_URL=http://api:8080
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH NEXT_PUBLIC_DEMO_LOGIN=$NEXT_PUBLIC_DEMO_LOGIN NEXT_PUBLIC_DEMO_EMAIL_DOMAIN=$NEXT_PUBLIC_DEMO_EMAIL_DOMAIN INTERNAL_API_URL=$INTERNAL_API_URL
ENV NEXT_TELEMETRY_DISABLED=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
WORKDIR /app
ARG NEXT_PUBLIC_BASE_PATH=
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV NEXT_PUBLIC_BASE_PATH=$NEXT_PUBLIC_BASE_PATH
ENV PORT=3002
ENV HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3002
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 CMD wget -qO- "http://127.0.0.1:3002${NEXT_PUBLIC_BASE_PATH}/api/health" >/dev/null || exit 1
CMD ["node", "server.js"]

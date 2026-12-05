# syntax=docker/dockerfile:1

# ---------- Build client (Vite + React) ----------
FROM node:22-alpine AS client-build
WORKDIR /app/client
COPY client/package.json client/package-lock.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# ---------- Build server (Express + TypeScript) ----------
FROM node:22-alpine AS server-build
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
RUN npm ci
COPY server/tsconfig.json ./
COPY server/src ./src
RUN npm run build

# ---------- Runtime ----------
FROM node:22-alpine AS runtime
ENV NODE_ENV=production \
    PORT=5000 \
    DATA_DIR=/app/server/data \
    CLIENT_DIST_DIR=/app/client/dist
WORKDIR /app/server

COPY server/package.json server/package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

COPY --from=server-build /app/server/dist ./dist
COPY server/sql ./sql
COPY --from=client-build /app/client/dist /app/client/dist

RUN mkdir -p /app/server/data && chown -R node:node /app/server/data
USER node

EXPOSE 5000
VOLUME ["/app/server/data"]

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/health" >/dev/null || exit 1

CMD ["node", "dist/index.js"]

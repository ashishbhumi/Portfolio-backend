# syntax=docker/dockerfile:1.7
# Portfolio API. Multi-stage: deps → build → small runtime image (non-root, tini, healthcheck).
#   docker build -t portfolio-api .
#   docker run --env-file .env -p 4000:4000 portfolio-api
#
# Node 24 LTS: NestJS 12 packages are ESM-only and are loaded through require(esm),
# which needs Node ≥ 20.19; Node 20 itself is past end of life.

ARG NODE_VERSION=24

FROM node:${NODE_VERSION}-alpine AS deps
WORKDIR /app
# mongodb-memory-server (tests only) must not download mongod during image builds.
ENV MONGOMS_DISABLE_POSTINSTALL=1
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci --no-audit --no-fund

FROM deps AS build
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build \
 && npm prune --omit=dev --no-audit --no-fund

FROM node:${NODE_VERSION}-alpine AS runtime
ENV NODE_ENV=production \
    PORT=4000
WORKDIR /app
RUN apk add --no-cache tini \
 && mkdir -p /app/.data/uploads \
 && chown -R node:node /app
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./

USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/v1/health" > /dev/null || exit 1

# tini forwards SIGTERM to Node, so graceful shutdown runs (in-flight requests finish).
ENTRYPOINT ["/sbin/tini", "--"]
CMD ["node", "dist/main.js"]

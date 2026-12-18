# Build context: the repository root (the API uses the shared workspace).
#   docker build -f apps/api/Dockerfile .

# ---- deps: all dependencies (incl. dev) of the api + shared workspaces
FROM node:24-slim AS deps
# Prisma's CLI (generate, migrate) looks for OpenSSL; the runtime image does not need it.
RUN apt-get update && apt-get install -y --no-install-recommends openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
# postinstall (prisma generate) needs the schema, which comes in the next stage
RUN npm ci -w api --include-workspace-root=false --ignore-scripts

# ---- build: generate the Prisma client and compile TypeScript
FROM deps AS build
COPY packages/shared packages/shared
COPY apps/api apps/api
WORKDIR /app/apps/api
# prisma generate does not connect; it only needs a URL to read the config
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build" npx prisma generate && npx tsc

# ---- migrate: one-off job that applies migrations and seeds the planets
FROM build AS migrate
ENV NODE_ENV=production
USER node
CMD ["sh", "-c", "npx prisma migrate deploy && npx prisma db seed"]

# ---- runtime: production dependencies + compiled code only
# --legacy-peer-deps: otherwise npm also installs @prisma/client's optional peers
# (the Prisma CLI, TypeScript...), ~250 MB the server never uses.
FROM node:24-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/
COPY packages/shared/package.json packages/shared/
RUN npm ci -w api --include-workspace-root=false --omit=dev --legacy-peer-deps --ignore-scripts && npm cache clean --force
COPY --from=build /app/apps/api/dist apps/api/dist
WORKDIR /app/apps/api
USER node
EXPOSE 3000
HEALTHCHECK --interval=15s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "fetch('http://localhost:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]

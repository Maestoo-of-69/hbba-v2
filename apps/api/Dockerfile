FROM node:22-alpine AS dependencies
WORKDIR /app
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN npm ci --no-audit --no-fund

FROM dependencies AS builder
COPY tsconfig.base.json ./
COPY apps/api ./apps/api
WORKDIR /app/apps/api
RUN npm run build

# Not part of the normal image: `docker build --target test -f apps/api/Dockerfile .`
# runs the engine tests and the TypeScript check with dev dependencies present.
FROM builder AS test
RUN npm test && npx tsc -p tsconfig.json --noEmit

FROM node:22-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production PORT=4100
# Prisma CLI (dev dependency) runs `migrate deploy` at start, so full node_modules are kept.
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json package-lock.json ./
COPY apps/api/package.json apps/api/package.json
COPY --from=builder /app/apps/api/dist ./apps/api/dist
COPY --from=builder /app/apps/api/prisma ./apps/api/prisma
COPY --from=builder /app/apps/api/prisma.config.ts ./apps/api/prisma.config.ts
WORKDIR /app/apps/api
USER node
EXPOSE 4100
CMD ["sh", "-c", "/app/node_modules/.bin/prisma migrate deploy && node dist/prisma/seed.js && exec node dist/src/index.js"]

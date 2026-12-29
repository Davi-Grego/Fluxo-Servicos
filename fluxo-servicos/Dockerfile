FROM node:24-bookworm-slim@sha256:f3690d9da7fcdea20facb2f14f08cbd0f6e442164d8b4bae44f11e850597b48f AS base
RUN apt-get update && apt-get install -y --no-install-recommends ca-certificates openssl && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM dependencies AS build
COPY . .
ARG NEXT_PUBLIC_FIREBASE_API_KEY
ARG NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
ARG NEXT_PUBLIC_FIREBASE_PROJECT_ID
ARG NEXT_PUBLIC_FIREBASE_APP_ID
ARG TCC_LEGAL_VERSION
ARG TCC_LEGAL_EFFECTIVE_DATE
ENV NEXT_TELEMETRY_DISABLED=1
RUN DATABASE_URL=file:/tmp/build.sqlite3 ./node_modules/.bin/prisma generate
RUN test -n "$NEXT_PUBLIC_FIREBASE_API_KEY" && test -n "$NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN" &&     test -n "$NEXT_PUBLIC_FIREBASE_PROJECT_ID" && test -n "$NEXT_PUBLIC_FIREBASE_APP_ID" &&     NODE_OPTIONS=--max-old-space-size=2048 DATABASE_URL=file:/tmp/build.sqlite3 npm run build

FROM dependencies AS migration-files
COPY deploy/prisma-runtime.cjs /tmp/prisma-runtime.cjs
RUN node /tmp/prisma-runtime.cjs

FROM base AS migrate
COPY --from=migration-files /migration/node_modules ./node_modules
COPY --chown=node:node prisma ./prisma
ENV NODE_ENV=production XDG_CACHE_HOME=/tmp/cache
USER node
ENTRYPOINT ["node", "/app/node_modules/prisma/build/index.js"]
CMD ["migrate", "deploy"]

FROM base AS runtime
ARG TCC_REVISION
LABEL org.opencontainers.image.source="https://github.com/Davi-Grego/TCC" org.opencontainers.image.revision="${TCC_REVISION}"
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000 HOSTNAME=0.0.0.0
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
USER node
EXPOSE 3000
CMD ["node", "server.js"]

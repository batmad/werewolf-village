FROM node:22-bookworm-slim AS frontend
WORKDIR /build
COPY package.json package-lock.json ./
COPY deploy/verify-lock.mjs ./deploy/verify-lock.mjs
RUN npm run lock:verify && npm ci --include=dev --no-audit --no-fund
COPY tsconfig.json ./
COPY src ./src
COPY react ./react
COPY deploy/build-react.mjs ./deploy/build-react.mjs
RUN npm run build:types && npm run build:react

FROM node:22-bookworm-slim
WORKDIR /app
COPY --chown=node:node package.json server.js engine.js storage.js movement.js stream.js snapshot.js rate-limit.js ./
COPY --chown=node:node deploy/migrate-state.mjs deploy/export-state.mjs deploy/preflight.mjs deploy/production-preflight.mjs deploy/smoke.mjs deploy/backup-state.mjs deploy/restore-state.mjs deploy/state-snapshot.js deploy/soak-active-load.mjs deploy/soak-metrics.js deploy/load-guard.js deploy/active-gameplay-load.mjs deploy/multiroom-active-load.mjs deploy/profile-sse.mjs deploy/production-acceptance.mjs deploy/production-gameplay-acceptance.mjs ./deploy/
COPY --chown=node:node public ./public
COPY --from=frontend --chown=node:node /build/public/ ./public/
RUN mkdir -p /app/data && chown node:node /app/data
USER node
ENV NODE_ENV=production HOST=0.0.0.0 PORT=3000 STATE_BACKEND=sqlite STATE_FILE=/app/data/sessions.sqlite CONTAINERIZED=true WEREWOLF_REQUIRE_REACT=true
EXPOSE 3000
STOPSIGNAL SIGTERM
HEALTHCHECK --interval=30s --timeout=5s CMD node -e "fetch('http://127.0.0.1:3000/ready').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node","server.js"]

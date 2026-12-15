FROM node:24.21.0-trixie-slim@sha256:173f125896c3b47ddf056734c7ea789d04595a6a08769a8f78e0df642781fb66 AS voice-test-build
RUN apt-get update && apt-get install -y --no-install-recommends git ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
RUN git init && git remote add origin https://github.com/n8n-io/nod.git && git fetch --depth=1 origin b90b9561ba98358f7d8e383f96bc23a18cb8a501 && git checkout --detach FETCH_HEAD && test "$(git rev-parse HEAD)" = b90b9561ba98358f7d8e383f96bc23a18cb8a501
COPY extract-workspace.mjs /tmp/extract-workspace.mjs
RUN node /tmp/extract-workspace.mjs /app /app/workspace-programs
COPY workspace-runtime.mjs workspace-launcher.mjs workspace-command-client.mjs /app/
COPY patch-embedded-ui.mjs patch-browser-launcher.mjs patch-browser-exposure.mjs patch-workspace-runtime.mjs request-uuid.mjs /tmp/
RUN node /tmp/patch-embedded-ui.mjs && node /tmp/patch-browser-launcher.mjs && node /tmp/patch-browser-exposure.mjs && node /tmp/patch-workspace-runtime.mjs
# Keep the upstream pin while selecting the patched cross-spawn release.
RUN grep -qx 'overrides:' pnpm-workspace.yaml \
    && sed -i "/^overrides:\$/a\  'cross-spawn@^7': 7.1.0" pnpm-workspace.yaml \
    && corepack enable \
    && pnpm install --lockfile-only --no-frozen-lockfile \
    && pnpm install --frozen-lockfile \
    && pnpm exec vite build --base=./

FROM voice-test-build AS build
RUN pnpm prune --prod && pnpm store prune \
    && node -e "if (require('cross-spawn/package.json').version !== '7.1.0') process.exit(1)"

FROM node:24.21.0-trixie-slim@sha256:173f125896c3b47ddf056734c7ea789d04595a6a08769a8f78e0df642781fb66 AS node
FROM docker:29.10.2-cli@sha256:7033d6e9290fd5ef08d3844decb87257ec87670a62865d5be57f8fa10bbb3a08 AS docker
FROM golang:1.26.4-trixie@sha256:f96cc555eb8db430159a3aa6797cd5bae561945b7b0fe7d0e284c63a3b291609 AS gosu
WORKDIR /src
RUN git init && git fetch --depth=1 https://github.com/tianon/gosu.git 6456aaa0f3c854d199d0f037f068eb97515b7513 \
    && git checkout --detach FETCH_HEAD && test "$(git rev-parse HEAD)" = 6456aaa0f3c854d199d0f037f068eb97515b7513
RUN CGO_ENABLED=0 GOTOOLCHAIN=local go build -mod=readonly -trimpath -o /out/gosu . \
    && go version -m /out/gosu

FROM postgres:17.12-trixie@sha256:97fb53376be3e4fb1a8a61421daa69dcc3bf2fa39bda3259f5245f9a455af1a9
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates libatomic1 && rm -rf /var/lib/apt/lists/* && groupadd -g 1000 node && useradd -m -u 1000 -g 1000 node && groupadd -g 1001 nodrelay && useradd -M -u 1001 -g 1001 -s /usr/sbin/nologin nodrelay
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=docker /usr/local/bin/docker /usr/local/bin/docker
COPY --from=gosu --chmod=755 /out/gosu /usr/local/bin/gosu
COPY --from=gosu /src/LICENSE /usr/share/doc/gosu/LICENSE
WORKDIR /app
COPY --from=build --chown=node:node /app/package.json ./
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/src ./src
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/docs/src/content/docs ./docs/src/content/docs
COPY --from=build /app/deployment/self-host/healthcheck.mjs ./healthcheck.mjs
COPY --from=build /app/workspace-programs /app/workspace-programs
COPY --from=build /app/LICENSE /usr/share/doc/nod/LICENSE
COPY ingress.mjs /app/ingress.mjs
COPY pairing-state.mjs pairing-receiver.mjs ha-mcp-bridge.mjs browser-transport.mjs browser-config.mjs browser-diagnostic.mjs workspace-config.mjs workspace-diagnostic.mjs workspace-transport.mjs workspace-launcher.mjs workspace-command-client.mjs workspace-command-diagnostic.mjs check-bot-workspace-launcher.mjs workspace-runtime.mjs check-workspace-runtime.mjs /app/
RUN node /app/check-bot-workspace-launcher.mjs && node --check /app/ingress.mjs && node --check /app/ha-mcp-bridge.mjs && node --check /app/browser-transport.mjs && node --check /app/browser-config.mjs && node --check /app/browser-diagnostic.mjs && node --check /app/workspace-config.mjs && node --check /app/workspace-diagnostic.mjs && node --check /app/workspace-transport.mjs && node --check /app/workspace-launcher.mjs && node --check /app/workspace-command-client.mjs && node --check /app/workspace-command-diagnostic.mjs && node --check /app/workspace-runtime.mjs && node --check /app/check-workspace-runtime.mjs
COPY run.sh /usr/local/bin/nod-native-preflight
RUN chmod 0755 /usr/local/bin/nod-native-preflight && sh -n /usr/local/bin/nod-native-preflight && node --version && postgres --version && test "$(gosu postgres id -u)" = "$(id -u postgres)"
HEALTHCHECK --interval=3s --timeout=2s --start-period=4m --start-interval=2s --retries=3 CMD ["node", "-e", "fetch('http://127.0.0.1:8099/', {signal: AbortSignal.timeout(1500)}).then(r => { process.exitCode = r.status === 403 ? 0 : 1; }, () => { process.exitCode = 1; })"]
ENTRYPOINT ["/usr/local/bin/nod-native-preflight"]

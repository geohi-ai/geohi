FROM node:24-bookworm-slim AS build
WORKDIR /app

RUN npm install --global pnpm@10.32.1
COPY package.json pnpm-lock.yaml ./
RUN pnpm fetch
COPY . .
RUN pnpm install --offline --frozen-lockfile && pnpm run build

FROM node:24-bookworm-slim
WORKDIR /app

ENV NODE_ENV=production \
    NITRO_HOST=0.0.0.0 \
    NITRO_PORT=3000
COPY --from=build --chown=node:node /app/.output ./

USER node
EXPOSE 3000
CMD ["node", "server/index.mjs"]

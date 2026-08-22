FROM node:22-alpine AS base
WORKDIR /app
RUN npm install -g pnpm

COPY pnpm-workspace.yaml package.json tsconfig.base.json ./
COPY packages/shared ./packages/shared
COPY apps/worker ./apps/worker

RUN pnpm install --frozen-lockfile=false
RUN pnpm --filter @taskflow/shared build
RUN pnpm --filter @taskflow/worker build

CMD ["pnpm", "--filter", "@taskflow/worker", "start"]

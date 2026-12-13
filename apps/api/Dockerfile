FROM node:22-alpine AS base
RUN corepack enable && corepack prepare pnpm@9.15.4 --activate
WORKDIR /app

COPY package.json pnpm-workspace.yaml pnpm-lock.yaml tsconfig.base.json ./
COPY packages ./packages
COPY apps/api ./apps/api

RUN pnpm install --frozen-lockfile --filter scry --filter @scry/api...
ENV NODE_ENV=production
EXPOSE 4000
CMD ["pnpm", "--filter", "@scry/api", "start"]

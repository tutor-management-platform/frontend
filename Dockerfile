# syntax=docker/dockerfile:1

# ---- build stage ----
FROM node:22-alpine AS build

# pnpm via corepack (exact version pinned by package.json "packageManager")
RUN corepack enable

WORKDIR /app

# Vite inlines VITE_API_URL into the bundle at build time
ARG VITE_API_URL
ENV VITE_API_URL=$VITE_API_URL

# Install deps first so this layer is cached until the lockfile changes.
# pnpm-workspace.yaml carries the approved dependency build scripts (allowBuilds).
COPY pnpm-lock.yaml package.json pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

# Build the SPA (regenerates the route tree, typechecks, then bundles)
COPY . .
RUN pnpm build

# ---- serve stage ----
FROM nginx:alpine AS serve

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]

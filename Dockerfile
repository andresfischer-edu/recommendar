# syntax=docker/dockerfile:1
# =============================================================================
# Recommend.ar — imagen de producción
# Modelo: se construye UNA vez (CI) y el MISMO artefacto se promueve por entornos.
# -----------------------------------------------------------------------------
#  builder : instala TODO y compila el SPA + el server (dist/).
#  runtime : solo deps de producción + dist/ → imagen final, usuario no-root.
#  migrate : builder + scripts/supabase, para correr migraciones como job aparte.
# =============================================================================

# ---------------------------------- 1. Builder ---------------------------------
FROM node:24-bookworm-slim AS builder
WORKDIR /app

# Capa de dependencias (cacheable si no cambian los lockfiles)
COPY package.json package-lock.json ./
RUN npm ci

# Código fuente + build (vite build + esbuild server.ts -> dist/server.cjs)
COPY . .
RUN npm run build

# ---------------------------------- 2. Runtime ---------------------------------
FROM node:24-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app

# Solo dependencias de producción. `vite` se importa dinámicamente solo en dev
# (NODE_ENV !== 'production'), así que `--omit=dev` lo excluye de la imagen runtime.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force

# Artefacto: SPA (dist/assets, index.html…) + dist/server.cjs
COPY --from=builder /app/dist ./dist

# Defensa en profundidad: no correr como root
USER node
EXPOSE 3000

# El endpoint /api/health ya existe en server.ts
HEALTHCHECK --interval=30s --timeout=5s --start-period=25s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"

# `dist/server.cjs` sirve API + SPA en el puerto 3000
CMD ["node", "dist/server.cjs"]

# ------------------------------- 3. Migrate (job) ------------------------------
# Job de un solo uso para aplicar migraciones contra el DATABASE_URL del entorno:
#   docker compose -f docker-compose.yml -f docker-compose.prod.yml run --rm migrate
FROM builder AS migrate
ENV NODE_ENV=production
CMD ["npx", "tsx", "scripts/apply_migrations.ts"]

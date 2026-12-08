# BD InfraAudit Monorepo

Public-interest infrastructure audit and transparency platform built with **NestJS + Prisma + PostgreSQL + Redis + Socket.IO** (`backend-nest-prisma`) and **Next.js 15 App Router + Tailwind CSS** (`frontend`), orchestrated with **Docker Compose** and exposed securely via **Cloudflare Tunnel (`cloudflared`)**.

---

## Architecture & Services

The root [`docker-compose.yml`](./docker-compose.yml) defines the `bd-infra-audit` stack on a dedicated bridge network (`bd-infra-audit-network`):

| Service | Container | Image / Build | Host Binding (Default) | Purpose |
| --- | --- | --- | --- | --- |
| `redis` | `bd-infra-audit-redis` | `redis:7-alpine` | `127.0.0.1:6380 -> 6379` | Append-only Redis store (`bd_infra_audit_redisdata` volume) for BullMQ queues, caching, and Socket.IO Redis adapter |
| `backend` | `bd-infra-audit-backend` | `./backend-nest-prisma/Dockerfile` | `127.0.0.1:4003 -> 4003` | NestJS REST API (`/api/v1`) & WebSockets, Prisma ORM connecting to external PostgreSQL (`DATABASE_URL`) |
| `frontend` | `bd-infra-audit-frontend` | `./frontend/Dockerfile` | `127.0.0.1:3006 -> 3006` | Next.js 15 SSR/App Router UI (`INTERNAL_API_URL=http://backend:4003`) |
| `cloudflared` | `bd-infra-audit-cloudflared` | `cloudflare/cloudflared:latest` | Internal (`bd-infra-audit-network`) | Cloudflare Zero Trust Tunnel routing public domains to `frontend:3006` and `backend:4003` |

> **Database Note:** PostgreSQL is configured externally via `DATABASE_URL` and `DIRECT_URL` in `.env` (e.g., managed PostgreSQL/Neon or a host PostgreSQL instance). It is intentionally not bundled as a container inside `docker-compose.yml`.
>
> **Loopback Binding:** Host ports (`6380`, `4003`, `3006`) bind to `127.0.0.1` by default (`REDIS_BIND_IP`, `BACKEND_BIND_IP`, `FRONTEND_BIND_IP`) so services are not unnecessarily exposed on public interfaces when fronted by Cloudflare Tunnel or a reverse proxy.

---

## Application Modules & Routes

### Frontend (`frontend`, Next.js 15 App Router)
- `/` — Overview dashboard, visual audit analytics, and featured dossiers
- `/reports` (with `/report` entry) — Searchable, filterable dossier archive with hybrid infinite scroll and floating pagination dock
- `/reports/[slug]` — Individual infrastructure audit dossier (budget/timeline variances, evidence grade, visitor view counter, and admin-approved YouTube documentary embeds)
- `/capital-flight` — `$234B` capital flight macro audit dashboard (sector channels, destination hubs, white-paper/GFI metrics)
- `/admin` — Admin dashboard for managing dossiers (create/update/delete, search, category/status filters, pagination), visual analytics charts, and moderating user-submitted YouTube video evidence
- `/sitemap.xml`, `/robots.txt`, dynamic Bangla SEO metadata (`lang="bn"`), and Open Graph image routes

### Backend (`backend-nest-prisma`, NestJS + Prisma)
- `authentication` & `user-management` — JWT auth and admin roles
- `audit` — Project dossiers, search/filters, budget & timeline analytics, view tracking, and public feedback/evidence workflows
- `audit-reports` — Structured audit report endpoints
- `capital-flight` — Capital flight sector and destination endpoints
- Health endpoint: `GET /api/v1/health`

---

## Quick Start (Docker Compose — Recommended)

### 1. Configure Environment Variables

Copy `.env.example` to `.env` at the repository root and fill in your PostgreSQL connection string, strong JWT secrets, public URLs, and Cloudflare Tunnel token:

```bash
cp .env.example .env
```

Required variables enforced by `docker-compose.yml`:
- `DATABASE_URL` (and optionally `DIRECT_URL`)
- `JWT_ACCESS_SECRET` & `JWT_REFRESH_SECRET`

Frontend public URLs (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_WS_URL`, `NEXT_PUBLIC_SITE_URL`) are passed both as **Docker build args** (baked into the Next.js client bundle) and runtime environment variables. If you change any `NEXT_PUBLIC_*` variable, rebuild the `frontend` image.

### 2. Build and Start the Stack

```bash
docker compose up -d --build
```

Check container health:

```bash
docker compose ps
```

If you are deploying to a fresh database, you can apply Prisma migrations automatically on container boot by setting `RUN_MIGRATIONS=true` in `.env` (handled by `backend-nest-prisma/docker-entrypoint.sh`).

### 3. Run Database Migrations & Seed Inside the Container

Once `backend` is running and `DATABASE_URL` is reachable:

```bash
# Apply production Prisma migrations
docker compose exec backend npx prisma migrate deploy --schema prisma/schema.prisma

# Seed the 53 infrastructure audit dossiers, capital flight dataset, and admin user
docker compose exec backend npm run prisma:seed
```

### 4. Local Verification Endpoints

- Frontend: `http://127.0.0.1:3006`
- Backend Health: `http://127.0.0.1:4003/api/v1/health`

---

## Common Docker Operations

```bash
# Stream logs for all services (or a specific service)
docker compose logs -f
docker compose logs -f backend frontend cloudflared

# Rebuild and restart a single service after code or .env changes
docker compose up -d --build frontend
docker compose up -d --build backend

# Stop containers (preserves Redis volume bd_infra_audit_redisdata)
docker compose down
```

If you are running without Cloudflare Tunnel locally, leave `CLOUDFLARE_TUNNEL_TOKEN` empty and set:
- `NEXT_PUBLIC_API_URL=http://localhost:4003/api/v1`
- `NEXT_PUBLIC_WS_URL=http://localhost:4003`
- `NEXT_PUBLIC_SITE_URL=http://localhost:3006`
- `CUSTOMER_WEB_URL=http://localhost:3006`
- `ADMIN_WEB_URL=http://localhost:3006`

---

## Local Development (Without Docker)

### Backend (`backend-nest-prisma`)

```bash
cd backend-nest-prisma
pnpm install
pnpm run prisma:sync
pnpm run prisma:migrate:dev
pnpm run prisma:seed
pnpm run start:dev
```

### Frontend (`frontend`)

```bash
cd frontend
pnpm install
pnpm run dev
```

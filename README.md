# BD InfraAudit Monorepo

Infrastructure audit platform with NestJS + Prisma + PostgreSQL + Redis + Socket.IO and Next.js App Router, including user YouTube video suggestions and admin approval for embedded playback.

## Quick Start

1. Copy `.env.example` to `.env` and set your secrets.
2. Start PostgreSQL and Redis (or run `docker compose up -d postgres redis`).
3. In `backend-nest-prisma`:
   ```bash
   pnpm install
   pnpm run prisma:sync
   pnpm prisma migrate dev --name init_infra_audit
   pnpm run prisma:seed
   pnpm start:dev
   ```
4. In `frontend`:
   ```bash
   pnpm install
   pnpm dev
   ```

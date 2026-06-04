# AI Compliance Assistant

A B2B SaaS that helps companies manage internal documents (SOPs, policies, ISO docs, HR handbooks), search them with natural language, generate audit checklists, and produce compliance reports — all grounded in the uploaded documents.

## Tech Stack

- **Monorepo:** pnpm + Turborepo
- **Frontend:** Next.js + TypeScript + Tailwind CSS + shadcn/ui
- **API:** NestJS
- **Worker:** NestJS standalone
- **Database:** PostgreSQL + pgvector (Prisma ORM)
- **Queue:** Redis + BullMQ
- **Storage:** Cloudflare R2 / S3-compatible
- **AI:** OpenAI / Gemini

## Structure

```
apps/
  web/      Next.js frontend
  api/      NestJS HTTP API
  worker/   NestJS background worker
packages/
  database/ Prisma schema + client (@repo/database)
  shared/   Shared enums, constants, types (@repo/shared)
  config/   Shared TS / ESLint / Prettier config (@repo/config)
  ui/       Reusable frontend components (@repo/ui)
docs/       Project documentation
```

## Quick Start

```bash
pnpm install                                          # install dependencies
cp .env.example .env                                  # configure environment
docker compose up -d                                  # start PostgreSQL + Redis
pnpm --filter @repo/database exec prisma migrate dev  # run migrations
pnpm turbo dev                                         # run all apps
```

## Common Commands

```bash
pnpm turbo build       # build all apps and packages
pnpm turbo typecheck   # type check
pnpm turbo lint        # lint
pnpm turbo test        # test
```

## Documentation

The single source of truth for agents and developers is [`AGENTS.md`](./AGENTS.md). Detailed specs live in [`docs/`](./docs):

| File | Contents |
|------|----------|
| `docs/product.md` | Product spec, use cases, MVP scope |
| `docs/architecture.md` | System architecture, folder structure, flows |
| `docs/database.md` | Schema design, entities, tenant isolation rules |
| `docs/api.md` | REST API endpoints, request/response shapes |
| `docs/workflow.md` | Upload, processing, chat, audit, report workflows |
| `docs/ai-rules.md` | AI behavior rules, prompt templates, citation policy |
| `docs/patterns.md` | NestJS module/service/repository/queue patterns |
| `docs/coding-standards.md` | TypeScript, naming, formatting, testing standards |

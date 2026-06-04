# Architecture

## Overview

AI Compliance Assistant uses a monorepo architecture with the frontend, backend API, worker, shared package, and database package in a single repository.

## Goals

- Easy to develop by a solo developer or a small team.
- Separate fast requests from heavy processing.
- Support asynchronous document processing.
- Support vector search using PostgreSQL + pgvector.
- Maintain tenant isolation between organizations.

## Recommended Tech Stack

```txt
Monorepo      : pnpm + Turborepo
Frontend      : Next.js + TypeScript
Backend       : NestJS
Worker        : NestJS standalone worker
Database      : PostgreSQL + pgvector
ORM           : Prisma
Queue         : Redis + BullMQ
Storage       : Cloudflare R2 / S3-compatible storage
AI Provider   : OpenAI / Gemini
```

## Monorepo Structure

```txt
ai-compliance-assistant/
├── apps/
│   ├── web/
│   ├── api/
│   └── worker/
│
├── packages/
│   ├── database/
│   ├── shared/
│   ├── config/
│   └── ui/
│
├── docs/
│   ├── product.md
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── workflow.md
│   ├── ai-rules.md
│   ├── patterns.md
│   └── coding-standards.md
│
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── docker-compose.yml
```

## Applications

### `apps/web`

Frontend application.

Responsibilities:

- Authentication pages
- Dashboard
- Document upload UI
- Document list
- Chat interface
- Audit checklist UI
- Report UI

Recommended stack:

- Next.js
- TypeScript
- Tailwind CSS
- shadcn/ui

### `apps/api`

Main backend API.

Responsibilities:

- Authentication integration
- Organization management
- Document upload request
- Chat request
- Audit request
- Report request
- Queue job creation
- Tenant-scoped API access

Recommended stack:

- NestJS
- Prisma
- BullMQ producer
- DTO validation

### `apps/worker`

Background worker app.

Responsibilities:

- Process uploaded documents
- Extract document text
- Chunk document text
- Generate embeddings
- Store document chunks
- Generate audit checklist
- Generate reports asynchronously

Recommended stack:

- NestJS standalone app
- BullMQ processor
- Prisma
- AI provider SDK

## Shared Packages

### `packages/database`

Contains:

- Prisma schema
- Prisma client
- Database utilities
- Database types

Used by:

- `apps/api`
- `apps/worker`

### `packages/shared`

Contains:

- Shared constants
- Shared types
- Shared validation schemas
- Enums
- Common utilities

### `packages/config`

Contains:

- Shared TypeScript config
- ESLint config
- Prettier config

### `packages/ui`

Optional package for reusable frontend components.

## High Level System Flow

```txt
User
 ↓
Next.js Web App
 ↓
NestJS API
 ↓
PostgreSQL + pgvector
 ↓
Redis Queue
 ↓
NestJS Worker
 ↓
AI Provider
```

## Document Processing Flow

```txt
Upload document
 ↓
Store original file in object storage
 ↓
Create document record
 ↓
Add processing job to Redis queue
 ↓
Worker extracts text
 ↓
Worker chunks text
 ↓
Worker generates embeddings
 ↓
Worker stores chunks in pgvector
 ↓
Document status becomes READY
```

## Chat Flow

```txt
User asks question
 ↓
API validates access
 ↓
Generate embedding from question
 ↓
Search relevant chunks in pgvector
 ↓
Build LLM context
 ↓
Generate answer
 ↓
Return answer with citations
```

## Queue Architecture

Queue is used for slow jobs:

- Document processing
- Text extraction
- Embedding generation
- Audit checklist generation
- Report generation

Recommended queues:

```txt
document-processing
embedding-generation
audit-generation
report-generation
```

## Storage Architecture

Original uploaded files are stored in object storage.

Recommended providers:

- Cloudflare R2
- AWS S3
- Supabase Storage
- MinIO for local development

Database only stores:

- File metadata
- Storage key
- Processing status
- Extracted chunks
- Embeddings

## AI Architecture

The system uses RAG.

RAG means:

```txt
Question
 ↓
Retrieve relevant document chunks
 ↓
Send chunks to LLM as context
 ↓
Generate answer based on context
```

The LLM must not answer from general knowledge when document context is required.

## Security Architecture

Security principles:

- Every organization has isolated data.
- Every query must include `organizationId`.
- Users can only access documents in their organization.
- File access must be authorized through API.
- Never expose raw storage keys publicly.
- Use signed URLs for private file access.

## Deployment

Recommended deployment for MVP:

```txt
Frontend  : Vercel
API       : Railway / Render / Fly.io
Worker    : Railway / Render / Fly.io
Database  : Supabase / Neon / Railway PostgreSQL
Redis     : Upstash / Railway Redis
Storage   : Cloudflare R2
```

## Future Architecture Considerations

Possible future improvements:

- Multi-region storage
- Advanced RBAC
- SSO
- Dedicated audit log service
- Per-tenant encryption
- On-premise deployment
- Usage-based billing

---

# Repository Folder Structure

## Recommended Full Structure

The recommended repository folder structure for the monorepo:

```txt
ai-compliance-assistant/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   │   ├── auth/
│   │   │   │   ├── organizations/
│   │   │   │   ├── documents/
│   │   │   │   ├── chat/
│   │   │   │   ├── audits/
│   │   │   │   └── reports/
│   │   │   ├── hooks/
│   │   │   ├── lib/
│   │   │   └── types/
│   │   ├── public/
│   │   ├── next.config.ts
│   │   └── package.json
│   │
│   ├── api/
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── common/
│   │   │   │   ├── decorators/
│   │   │   │   ├── filters/
│   │   │   │   ├── guards/
│   │   │   │   ├── interceptors/
│   │   │   │   └── pipes/
│   │   │   ├── config/
│   │   │   ├── modules/
│   │   │   │   ├── auth/
│   │   │   │   ├── organizations/
│   │   │   │   ├── users/
│   │   │   │   ├── documents/
│   │   │   │   ├── chat/
│   │   │   │   ├── audits/
│   │   │   │   ├── reports/
│   │   │   │   ├── storage/
│   │   │   │   ├── queue/
│   │   │   │   └── ai/
│   │   │   └── shared/
│   │   ├── test/
│   │   └── package.json
│   │
│   └── worker/
│       ├── src/
│       │   ├── main.ts
│       │   ├── worker.module.ts
│       │   ├── processors/
│       │   │   ├── document-processing.processor.ts
│       │   │   ├── audit-generation.processor.ts
│       │   │   └── report-generation.processor.ts
│       │   ├── modules/
│       │   │   ├── documents/
│       │   │   ├── parser/
│       │   │   ├── chunking/
│       │   │   ├── embeddings/
│       │   │   ├── audits/
│       │   │   ├── reports/
│       │   │   ├── storage/
│       │   │   └── ai/
│       │   └── shared/
│       ├── test/
│       └── package.json
│
├── packages/
│   ├── database/
│   │   ├── prisma/
│   │   │   ├── schema.prisma
│   │   │   ├── migrations/
│   │   │   └── seed.ts
│   │   ├── src/
│   │   │   ├── prisma.service.ts
│   │   │   ├── prisma.module.ts
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── shared/
│   │   ├── src/
│   │   │   ├── constants/
│   │   │   ├── enums/
│   │   │   ├── types/
│   │   │   ├── schemas/
│   │   │   └── index.ts
│   │   └── package.json
│   │
│   ├── config/
│   │   ├── eslint/
│   │   ├── typescript/
│   │   │   ├── base.json
│   │   │   ├── next.json
│   │   │   └── nest.json
│   │   ├── prettier/
│   │   └── package.json
│   │
│   └── ui/
│       ├── src/
│       │   ├── components/
│       │   ├── lib/
│       │   └── index.ts
│       └── package.json
│
├── docs/
│   ├── product.md
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── workflow.md
│   ├── ai-rules.md
│   ├── patterns.md
│   └── coding-standards.md
│
├── scripts/
│   ├── dev.sh
│   ├── db-migrate.sh
│   └── db-seed.sh
│
├── docker/
│   ├── api.Dockerfile
│   ├── worker.Dockerfile
│   └── web.Dockerfile
│
├── .env.example
├── .gitignore
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
├── tsconfig.json
└── README.md
```

## Minimal MVP Structure

For the early stage, you do not need to create all folders right away.

Use this minimal structure first:

```txt
ai-compliance-assistant/
├── apps/
│   ├── web/
│   ├── api/
│   └── worker/
│
├── packages/
│   ├── database/
│   ├── shared/
│   └── config/
│
├── docs/
│   ├── product.md
│   ├── architecture.md
│   ├── database.md
│   ├── api.md
│   ├── workflow.md
│   ├── ai-rules.md
│   ├── patterns.md
│   └── coding-standards.md
│
├── docker-compose.yml
├── package.json
├── pnpm-workspace.yaml
├── turbo.json
└── tsconfig.json
```

`packages/ui` can be added later once frontend components start to grow.

## Folder Responsibilities

### `apps/web`

Frontend Next.js.

Responsibilities:

- Dashboard UI
- Authentication pages
- Organization switcher
- Document upload page
- Document list
- Chat interface
- Audit checklist UI
- Report UI

Structure:

```txt
apps/web/src/
├── app/
│   ├── (auth)/
│   │   ├── layout.tsx        # Auth layout (redirect if authenticated)
│   │   ├── login/page.tsx    # Login page
│   │   └── register/page.tsx # Register page
│   ├── (dashboard)/
│   │   ├── layout.tsx        # Dashboard layout with sidebar
│   │   ├── dashboard/page.tsx
│   │   ├── documents/page.tsx
│   │   ├── chat/page.tsx
│   │   ├── audits/page.tsx
│   │   └── reports/page.tsx
│   ├── layout.tsx            # Root layout with AuthProvider
│   └── page.tsx              # Root redirect
├── components/
│   └── ui/                   # shadcn/ui components
├── features/
│   └── auth/
│       └── auth-context.tsx  # AuthProvider + useAuth hook
├── lib/
│   ├── api.ts                # API client
│   └── utils.ts              # shadcn/ui utilities
└── types/
    ├── auth.ts               # Auth types
    └── index.ts
```

### `apps/api`

NestJS HTTP API.

Responsibilities:

- REST API
- Authentication validation
- Organization access control
- Document upload endpoint
- Chat endpoint
- Audit endpoint
- Report endpoint
- Queue producer
- Storage access

### `apps/worker`

NestJS background worker.

Responsibilities:

- Document processing
- Text extraction
- Chunking
- Embedding generation
- Audit checklist generation
- Report generation

### `packages/database`

Shared database package.

Responsibilities:

- Prisma schema
- Prisma client
- Prisma module
- Prisma service
- Database seed script

### `packages/shared`

Shared business types and constants.

Responsibilities:

- Shared enums
- Shared constants
- Shared types
- Shared schemas
- Reusable utility functions

### `packages/config`

Shared configuration package.

Responsibilities:

- Shared TypeScript config
- ESLint config
- Prettier config
- Common tooling config

### `docs`

Project documentation.

Responsibilities:

- Product specification
- Architecture
- Database design
- API specification
- Workflow
- AI rules
- Implementation patterns
- Coding standards

## API Module Structure

Recommended pattern for NestJS API modules:

```txt
apps/api/src/modules/documents/
├── documents.module.ts
├── documents.controller.ts
├── documents.service.ts
├── documents.repository.ts
├── dto/
│   ├── upload-document.dto.ts
│   └── update-document.dto.ts
└── types/
    └── document.types.ts
```

Important API modules:

```txt
auth/
organizations/
users/
documents/
chat/
audits/
reports/
storage/
queue/
ai/
```

## Worker Module Structure

Recommended pattern for worker modules:

```txt
apps/worker/src/
├── processors/
│   ├── document-processing.processor.ts
│   ├── audit-generation.processor.ts
│   └── report-generation.processor.ts
│
└── modules/
    ├── documents/
    ├── parser/
    ├── chunking/
    ├── embeddings/
    ├── audits/
    ├── reports/
    ├── storage/
    └── ai/
```

Worker modules should not expose HTTP endpoints.

The worker only listens to queue jobs and processes background tasks.

---

# Local Development Setup

## Required Tools

Install the following tools before creating the project:

```txt
Node.js LTS
pnpm
Git
Docker Desktop
VS Code
```

Recommended optional tools:

```txt
Postman / Insomnia
TablePlus / DBeaver
RedisInsight
```

## Installation Order

### 1. Install Node.js LTS

Use the Node.js LTS version.

Verify installation:

```bash
node -v
npm -v
```

### 2. Install pnpm

```bash
npm install -g pnpm
```

Verify installation:

```bash
pnpm -v
```

### 3. Install Git

Verify installation:

```bash
git --version
```

### 4. Install Docker Desktop

Docker is used to run local services:

- PostgreSQL
- pgvector
- Redis
- MinIO optional

Verify installation:

```bash
docker -v
docker compose version
```

### 5. Install NestJS CLI

```bash
npm install -g @nestjs/cli
```

Verify installation:

```bash
nest --version
```

## Create Project Folder

```bash
mkdir ai-compliance-assistant
cd ai-compliance-assistant
git init
pnpm init
```

## Create Workspace File

Create the `pnpm-workspace.yaml` file:

```yaml
packages:
  - "apps/*"
  - "packages/*"
```

## Install Turborepo

```bash
pnpm add -D turbo
```

Create the `turbo.json` file:

```json
{
  "$schema": "https://turbo.build/schema.json",
  "tasks": {
    "dev": {
      "cache": false,
      "persistent": true
    },
    "build": {
      "dependsOn": ["^build"],
      "outputs": [".next/**", "dist/**"]
    },
    "lint": {},
    "test": {}
  }
}
```

## Create Main Folders

```bash
mkdir -p apps packages docs docker scripts
mkdir -p packages/database packages/shared packages/config
```

## Create Next.js App

```bash
pnpm create next-app apps/web --typescript --tailwind --eslint --app --src-dir --import-alias "@/*"
```

## Create NestJS API App

```bash
nest new apps/api --package-manager pnpm
```

If NestJS creates a standalone git repo inside `apps/api`, remove nested git folder:

```bash
rm -rf apps/api/.git
```

## Create NestJS Worker App

```bash
nest new apps/worker --package-manager pnpm
```

If NestJS creates a standalone git repo inside `apps/worker`, remove nested git folder:

```bash
rm -rf apps/worker/.git
```

## Create Package Files

Create `packages/shared/package.json`:

```json
{
  "name": "@repo/shared",
  "version": "0.0.1",
  "private": true,
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

Create `packages/database/package.json`:

```json
{
  "name": "@repo/database",
  "version": "0.0.1",
  "private": true,
  "main": "src/index.ts",
  "types": "src/index.ts"
}
```

Create folders:

```bash
mkdir -p packages/shared/src
mkdir -p packages/database/src
mkdir -p packages/database/prisma
touch packages/shared/src/index.ts
touch packages/database/src/index.ts
```

## Install Common Dependencies

From root:

```bash
pnpm add -w @prisma/client
pnpm add -w -D prisma typescript
```

For NestJS API and worker:

```bash
pnpm add @nestjs/config @nestjs/bullmq bullmq ioredis -F api
pnpm add @nestjs/config @nestjs/bullmq bullmq ioredis -F worker
```

For AI and storage:

```bash
pnpm add openai @aws-sdk/client-s3 @aws-sdk/s3-request-presigner -F api
pnpm add openai @aws-sdk/client-s3 @aws-sdk/s3-request-presigner -F worker
```

For validation:

```bash
pnpm add class-validator class-transformer -F api
```

## Local Infrastructure

Create `docker-compose.yml` for local PostgreSQL, pgvector, and Redis:

```yaml
services:
  postgres:
    image: pgvector/pgvector:pg16
    container_name: ai_compliance_postgres
    ports:
      - "5432:5432"
    environment:
      POSTGRES_USER: ai_user
      POSTGRES_PASSWORD: ai_password
      POSTGRES_DB: ai_compliance
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7
    container_name: ai_compliance_redis
    ports:
      - "6379:6379"

volumes:
  postgres_data:
```

Run services:

```bash
docker compose up -d
```

## Environment Variables

Create `.env.example`:

```env
DATABASE_URL="postgresql://ai_user:ai_password@localhost:5432/ai_compliance"
REDIS_URL="redis://localhost:6379"

S3_ENDPOINT=""
S3_REGION="auto"
S3_BUCKET=""
S3_ACCESS_KEY_ID=""
S3_SECRET_ACCESS_KEY=""

OPENAI_API_KEY=""

JWT_SECRET="change-me"
APP_URL="http://localhost:3000"
API_URL="http://localhost:4000"
```

Create local `.env` from example:

```bash
cp .env.example .env
```

## Recommended First Development Milestone

Initial build order:

```txt
1. Setup monorepo
2. Setup Docker Compose
3. Setup Prisma
4. Create basic database schema
5. Setup API health endpoint
6. Setup web dashboard shell
7. Setup document upload endpoint
8. Setup document processing worker
9. Setup document chunking + embedding
10. Setup chat with document
```


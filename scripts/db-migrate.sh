#!/bin/bash
# Run Prisma migrations
pnpm --filter @repo/database exec prisma migrate dev

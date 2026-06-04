#!/bin/bash
# Run Prisma seed
pnpm --filter @repo/database exec prisma db seed

#!/bin/bash
# Start local infrastructure and all apps in dev mode
docker compose up -d
pnpm turbo dev

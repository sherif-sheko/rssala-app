# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Artifacts

- **Schedo** (`artifacts/schedo`) — Arabic-first mobile scheduling app (Expo). Schedules WhatsApp/SMS/Call/Email/Reminders with local notifications and quick-action launches into the destination app. Uses AsyncStorage for persistence. Cairo font for Arabic UI.
  - Multi-recipient WhatsApp uses native OS share sheet so the user multi-selects contacts inside WhatsApp's own picker (one tap, one message). SMS multi-recipient falls back to sequential queue (SMS apps don't support multi-share).
  - WhatsApp image attachments (gallery/camera) — copied to `documentDirectory` so they persist until the scheduled time. Voice recording also persisted. Shared via OS share sheet.
  - WhatsApp group sending via invite link (message auto-copied to clipboard).
  - Custom notification ringtones for reminders (5 bundled WAV sounds + system default).

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.

# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Artifacts

- **رسالة / Risala** (`artifacts/schedo`) — Arabic-first (RTL, Cairo font) mobile scheduling app (Expo SDK 54). Schedules WhatsApp/SMS/Call/Email/Reminders with local notifications and auto-send via Android Accessibility Service.
  - **App name**: رسالة (`app.json` → `name: "رسالة"`)
  - **Android package**: `io.schedo.app`
  - **WhatsApp auto-send**: AlarmManager + Android Accessibility Service (no user notification, sends automatically at scheduled time)
  - **Multiple WhatsApp accounts**: user picks `com.whatsapp` vs `com.whatsapp.w4b` (business) before contact selection via `WaAccountPicker`
  - **Permissions onboarding**: `PermissionsOnboarding` modal shown on first launch, tracked via AsyncStorage
  - **Icon fonts**: Feather, Ionicons, FontAwesome5 all loaded in `useFonts` (4-second timeout fallback prevents blank screen on slow networks)
  - Multi-recipient WhatsApp uses native OS share sheet. SMS multi-recipient: sequential queue.
  - WhatsApp image attachments (gallery/camera) copied to `documentDirectory`. Voice recording also persisted.
  - WhatsApp group sending via invite link (message auto-copied to clipboard).
  - Custom notification ringtones for reminders (5 bundled WAV sounds + system default).

## Metro Config (Critical for Expo Go icon support)

`artifacts/schedo/metro.config.js` is configured to:
- `watchFolders: [workspaceRoot]` — expose pnpm workspace root to Metro
- `nodeModulesPaths: [projectRoot/node_modules, workspaceRoot/node_modules]`
- `unstable_enableSymlinks: true` — follow pnpm symlinks to find font files

Without these, `@expo/vector-icons` fonts cannot be found through pnpm symlinks and show as boxes.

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

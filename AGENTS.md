# Ajaia Docs

A lightweight collaborative document editor. The plan and the order of work are in GitHub issue #1.

## Ownership

Two agents work on this repository at the same time. Stay within your own paths.

| Area | Owner | Paths |
|---|---|---|
| Backend | Codex | `src/app/api/**`, `src/server/**`, `drizzle/**` |
| Frontend | Claude | `src/app/**` except `api`, `src/components/**`, `src/client/**` |
| Contract | Both | `src/shared/**` |

- `src/shared/contract.ts` defines every request, response, limit and error code. Import from it instead of redefining any of them.
- Change `src/shared/**` only in a separate commit that says why, because both sides depend on it.
- The frontend uses the backend only through the HTTP API and never imports from `src/server`.

## Commands

| Command | Purpose |
|---|---|
| `pnpm lint` | ESLint |
| `pnpm typecheck` | Generate route types, then run TypeScript |
| `pnpm test` | Vitest |
| `pnpm build` | Production build |

CI runs all four on every pull request. Tests sit next to the code they cover, as `*.test.ts`.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

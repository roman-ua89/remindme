# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## How you work

The orchestrator flow (branch, `builder` briefs, `reviewer`, commit, push, PR) runs only when I invoke `/task`; its rules live in `.claude/skills/task/SKILL.md`. Without `/task`, work directly on the current branch, `dev` included: edit code yourself, and don't create branches, commit or push unless I ask.

- Backlog: `docs/agile/backlog.md` is where I collect desired tasks. Don't read it or pick up tasks from it on your own. Only when I ask for it and name a task from it. A backlog task runs through `/task`, and its backlog number is the branch number.
  Once a task from the backlog is done, mark its title with a `Done` prefix (e.g. `## Task 1. Title` → `## Done Task 1. Title`).
  Never take or execute a task whose title starts with `Done`; treat it as finished.

## Project

RemindMe is a spaced-revision app: users build a **Category → Topic → Card** hierarchy, where a card is a title plus up to 20 ordered blocks (Text/TipTap, Code/CodeMirror, Image, List, Link). The **Player** (`/player`) serves cards one at a time for revision; Done/Skip bump `revisedCount`/`skippedCount`; a "I remember" (Done) that is a card's first answer of the local day also bumps `recalledCount`, the drops behind `GET /activity/score`.

npm workspaces monorepo (Node `^26`, install from the repo root only):

| Package | Path | Stack |
|---------|------|-------|
| `remindme` (frontend) | `frontend/` | Vite + React 19 SPA, TanStack Router (file-based) + TanStack Query, shadcn/ui on `@base-ui/react`, Tailwind v4, react-hook-form + Zod, Axios |
| `@remindme/backend` | `backend/` | Express 5, Prisma 6 + PostgreSQL, JWT in httpOnly cookie, multer uploads to a storage driver (local disk or Vercel Blob) |
| `@remindme/contracts` | `packages/contracts/` | Shared Zod schemas + inferred DTO types (wire format). Consumed as TS source via `exports` subpaths, e.g. `@remindme/contracts/entities` — no build step |

## Commands

```bash
npm install                       # from repo root
npm run ci                        # typecheck, lint, format:check, test, build (repo root)
npm run dev:backend               # tsx watch, http://localhost:3000/api/v1
npm run dev:frontend              # vite, http://localhost:5173

# Backend DB (run in backend/, or via root `npm run db:* `)
docker compose up -d              # local Postgres + Mailpit inbox at http://localhost:8025 (MAIL_DRIVER=mailpit)
npm run db:migrate                # prisma migrate dev — also use after editing schema.prisma
npm run db:generate               # regenerate Prisma client
npm run db:seed:base              # roles, permissions
npm run db:seed:dev               # dev admin admin@remindme.local / admin12345
npm run db:studio
npm run test:integration          # backend tests against the real DB (migrated + db:seed:base); not part of `npm run ci`

# Frontend (run in frontend/)
npm run lint                      # eslint (@tanstack/eslint-config)
npm run check                     # prettier --check
npx prettier --write <files>      # format changed files (see conventions)
npm run test                      # vitest run; single file: npx vitest run path/to/file.test.ts
npm run generate-routes           # regenerate src/routeTree.gen.ts (also done by the vite plugin)
npx tsc --noEmit                  # type-check (vite build does not type-check)

# Backend type-check / build
npm run build -w backend          # tsc → backend/dist
```

Env: copy `backend/.env.example` → `backend/.env` (`JWT_SECRET` ≥16 chars required; `CORS_ORIGIN` must match the Vite origin) and `frontend/.env.example` → `frontend/.env` (leave `VITE_API_URL` unset: the app then calls the relative `/api/v1`, which the Vite `/api` proxy forwards to `localhost:3000`). Swagger UI at `/api/docs` in development (spec hand-written in `backend/src/openapi/spec.ts`).

## Architecture

Before changing an area, read the doc in its row.

| Changing | Read |
|---|---|
| Project overview, features, local setup | [README.md](README.md) |
| Product behaviour, pages, business rules | [PRODUCT.md](frontend/docs/PRODUCT.md) |
| Frontend structure, forms, card constructor, lists, i18n | [ARCHITECTURE.md](frontend/docs/ARCHITECTURE.md) |
| Player pack, batch session, card states | [PLAYER.md](frontend/docs/PLAYER.md) |
| Backend structure, request flow, errors, media | [ARCHITECTURE.md](backend/docs/ARCHITECTURE.md) |
| Database writes per API action, block JSON | [DATA.md](backend/docs/DATA.md) |
| Backend setup, env variables | [README.md](backend/README.md) |
| Sign-in, sessions, account flows, rate limits | [auth.md](docs/auth.md) |
| Levels and drops | [score-progression.md](docs/score-progression.md) |
| Deploy, rollback, production problems | [runbook.md](docs/runbook.md) |
| The `/task` flow | [orchestrator.md](docs/orchestrator.md) |
| Card import (an idea, not built) | [card-import-plan.md](docs/card-import-plan.md) |
| Past decisions, by area | [decisions/](docs/agile/decisions/) |
| Known traps, by area | [known-issues/](docs/agile/known-issues/) |

Key rules:

- An API shape change touches `packages/contracts/src/<domain>.ts` → `backend/src/modules/<domain>/` → `frontend/src/features/<domain>/`, plus `backend/src/openapi/spec.ts`.
- Contracts import only `zod`. Never hand-duplicate DTO types on either side.
- Backend modules should not import each other's services (two exceptions: backend `ARCHITECTURE.md` §5). Services return contract DTOs, never Prisma types.
- Query keys come only from `lib/query-keys.ts`. One hook per file in `queries/`.
- Never edit `routeTree.gen.ts` by hand.
- `components/ui/` never imports features.

## Conventions

- **Formatting:** both packages use 4-space indent, single quotes, semicolons, trailing commas (printWidth 150 frontend / 120 backend). A `PostToolUse` hook (`.claude/hooks/format-file.sh`) runs prettier and eslint on every edited `frontend/src` `.ts`/`.tsx` file, so formatting of those files is not a manual step.
- **Translations:** every user-facing string (text, labels, aria-labels, placeholders, toasts, form messages) goes through i18next with a key in both `frontend/src/i18n/locales/en/<area>.json` and `uk/<area>.json`, never a hard-coded literal; this includes designs implemented from artifacts. Admin pages (`features/admin`) stay English. See `frontend/docs/ARCHITECTURE.md` "Interface language".

The rules for components, navigation from buttons, confirming destructive actions and forms are in `.claude/rules/`; they load when a matching frontend file is opened.

## Docs

- One fact has one home. Link to it, don't copy it.
- Describe only what is in the code now. Ideas go to the backlog.
- No changelogs, file lists, route trees or column tables.
- Write what the code can't show: why, side effects, traps.
- Fixing a known issue deletes its entry; a new decision replaces the old one.
- A finished plan moves its lasting rules to the right doc, then is deleted.

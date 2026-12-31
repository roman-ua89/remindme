<p align="center">
  <img src="frontend/public/favicon.svg" width="72" alt="RemindMe logo" />
</p>

<h1 align="center">RemindMe</h1>

<p align="center">
  A spaced-revision app: build your own library of notes, code snippets, images, lists and links,<br />
  then revise it one card at a time so nothing you learned slips away.
</p>

<p align="center">
  <img src="docs/images/tree-growth.png" width="720" alt="Your tree grows from a sprout at level 1 to an apple tree at level 6 as you revise daily" />
</p>

<p align="center">
  <a href="https://github.com/roman-ua89/remindme/actions/workflows/pipeline.yml"><img src="https://github.com/roman-ua89/remindme/actions/workflows/pipeline.yml/badge.svg?branch=dev" alt="Pipeline" /></a>
  <img src="https://img.shields.io/badge/node-26-339933?logo=nodedotjs&logoColor=white" alt="Node 26" />
  <img src="https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
</p>

<p align="center">
  <a href="https://remindme-app-desktop.vercel.app" target="_blank"><img src="https://img.shields.io/badge/Open_the_app-%E2%86%92-a65d45?style=for-the-badge" height="40" alt="Open the app" /></a><br />
  Built for screens 768px wide and up. <br /> Mobile view is coming soon.
</p>

## Preview

The app is [live](https://remindme-app-desktop.vercel.app), and the images are a tour with demo data. Click any image to see it full size.

```mermaid
flowchart LR
    A["Build<br/>Category → Topic → Card"] --> B["Revise<br/>in the Player"]
    B --> C["Earn drops<br/>1 card recalled = 1 drop"]
    C --> D["Grow your tree<br/>6 levels"]
    D -.->|"come back tomorrow"| B
```

<table>
<tr>
<td width="50%" valign="top" align="center">
<a href="docs/images/home-guest.png" target="_blank"><img src="docs/images/home-guest.png" width="400" alt="Home, signed out" /></a><br />
<b>Home, signed out</b><br />
<sub>What a new visitor sees: the idea, three steps and a way to sign up.</sub>
</td>
<td width="50%" valign="top" align="center">
<a href="docs/images/home-user.png" target="_blank"><img src="docs/images/home-user.png" width="400" alt="Home, signed in" /></a><br />
<b>Home, signed in</b><br />
<sub>Your tree and its drops, memory states and monthly activity charts.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="center">
<a href="docs/images/categories.png" target="_blank"><img src="docs/images/categories.png" width="400" alt="Categories" /></a><br />
<b>Categories</b><br />
<sub>Topic and card counts, memory progress, and one click to revise.</sub>
</td>
<td width="50%" valign="top" align="center">
<a href="docs/images/entities.png" target="_blank"><img src="docs/images/entities.png" width="400" alt="Cards" /></a><br />
<b>Cards</b><br />
<sub>Search, each card's memory state and a switch to hide it from the Player.</sub>
</td>
</tr>
<tr>
<td width="50%" valign="top" align="center">
<a href="docs/images/constructor.png" target="_blank"><img src="docs/images/constructor.png" width="400" alt="Card constructor" /></a><br />
<b>Card constructor</b><br />
<sub>Build a card from text, code, list and link blocks; drag to reorder.</sub>
</td>
<td width="50%" valign="top" align="center">
<a href="docs/images/player.png" target="_blank"><img src="docs/images/player.png" width="400" alt="Player" /></a><br />
<b>Player</b><br />
<sub>Revise one card at a time: <kbd>Space</kbd> shows the answer, then <kbd>1</kbd> for Not yet, <kbd>2</kbd> for I remember.</sub>
</td>
</tr>
</table>

### Progress tree: all levels

<p align="center">
  <a href="docs/images/tree-levels.png" target="_blank"><img src="docs/images/tree-levels.png" width="100%" alt="The six tree levels: Sprout, Seedling, Sapling, Leaves, Blossom and Apples, with the drops each one needs" /></a>
</p>

## Agentic workflow

How a task moves through the orchestrator (main Claude session), the `builder` and `reviewer` agents, and the skills `task`, `create-branch`, `commit-message`, `push-commit` and `reflect`.
The flow runs only when the user invokes `/task`; outside it, the main session edits directly on the current branch. Rules live in [CLAUDE.md](CLAUDE.md); the task lifecycle in the `task` skill; agents in `.claude/agents/`; skills in `.claude/skills/`.

### Process

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 20, 'rankSpacing': 30, 'padding': 6}}}%%
flowchart TD
    BL[/"Backlog task, only when named"/] -.-> BR
    T(["User invokes /task"]) --> BR
    BR["create-branch skill"] --> P["Read progress, known-issues"]
    P --> G["Gap check: description vs code"]
    G -->|"no gaps"| BF["Plan briefs"]
    G -->|"gaps"| Q["Answer here or in plan file?"]
    Q -->|"here: question dialogs"| PF["Write plan file"]
    Q -->|"in file: user fills answers, says go"| PF
    PF --> BF
    BF --> B["builder: code + npm run ci, parallel if no overlap"]
    B --> V["Done when passes?"]
    V -->|"fail, return with errors"| B
    V -->|"after 3 returns"| X(["Stop and ask human"])
    V -->|"ok, log progress.md"| J["All briefs accepted?"]
    J -->|"no, next brief"| BF
    J -->|"yes"| RV["Reviewer accepts?"]
    RV -->|"no, fix"| BF
    RV -->|"yes"| REC["Record decisions, known-issues; backlog Done"]
    REC -->|"no plan file"| CM["commit-message skill: show draft"]
    REC -->|"plan file"| KD["Keep or delete plan file?"]
    KD --> CM
    CM --> CB["Commit approved?"]
    CB -->|"draft edited"| CM
    CB -->|"Not yet or dismissed"| U(["Stop, work stays uncommitted"])
    CB -->|"Commit, on task branch"| PC["push-commit: push and open PR?"]
    PC -->|"Not yet"| LP(["Stop, stays on task branch"])
    PC -->|"Push and open PR, switch to dev"| PR["Human merges PR when checks green"]
    PR -.-> RF[/"reflect skill, on request"/]
```

### Roles

| Who | Does | Never does |
|-----|------|------------|
| Orchestrator | Runs each task through the `task` skill: plans, runs `create-branch` at task start (it pulls `dev` first), checks the description against the code and asks one round of gap questions (in a dialog or a plan file under `docs/agile/plans/`, written only when gaps are found), writes briefs, runs "Done when", accepts work, runs `commit-message` and `push-commit` (commits, pushes and opens the PR only after a click; push-commit then switches back to `dev`), updates `docs/` | Writes code (except 1-2 line fixes), merges, pushes `dev` |
| `builder` | Implements one brief, runs "Done when" and `npm run ci` unless only safe `.md` files changed (the check in `builder.md` step 3), reports | Touches "Don't touch" files |
| `reviewer` | Compares `git diff` with briefs, the plan file (if any) and `docs/agile/decisions.md` | Changes anything |
| `reflect` | Lists what went wrong, proposes minimal edits | Changes anything before approval |
| Human | Invokes `/task`, answers gap questions, keeps or deletes the plan file, clicks Commit or Push and open PR, merges PRs once checks are green, names backlog tasks, approves `reflect` edits, answers after 3 failed returns | |

Source: [docs/orchestrator.md](docs/orchestrator.md).

## Features

- **Your own hierarchy.** Organise knowledge as **Category → Topic → Card**, with search and pagination on every list.
- **Card constructor.** A card is a title plus up to 20 ordered blocks: rich text (TipTap), code (CodeMirror), image, list or link. Reorder blocks by drag and drop and preview before saving.
- **Player.** Revise cards in small packs, forgotten and due cards first, with a timer and pack progress. The term comes first, and **Show answer** (`Space`) opens the rest. **I remember** and **Not yet** (keyboard: `2` / `1`) update each card's revision counts.
- **Fair scheduling.** Each pack keeps one place for a new card, so new cards neither wait for the old ones nor push them out.
- **Progress.** Monthly **Daily activity** and **Revision time** charts, counted by your local day, plus a tree with six growth levels: each card you recall earns a drop, at most one per card per day, and the tree never shrinks.
- **Visibility and markers.** Hide whole topics or single cards from the Player without deleting them.
- **Accounts.** Cookie-based login with roles and permissions; admins can manage users.

## Tech stack

### Frontend

<img src="https://cdn.simpleicons.org/react" width="20" height="20" align="absmiddle" alt="" />&nbsp;React 19&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/typescript" width="20" height="20" align="absmiddle" alt="" />&nbsp;TypeScript&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/vite" width="20" height="20" align="absmiddle" alt="" />&nbsp;Vite&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/tanstack/000000/ffffff" width="20" height="20" align="absmiddle" alt="" />&nbsp;TanStack Router&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/reactquery" width="20" height="20" align="absmiddle" alt="" />&nbsp;TanStack Query&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/tailwindcss" width="20" height="20" align="absmiddle" alt="" />&nbsp;Tailwind CSS v4&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/shadcnui/000000/ffffff" width="20" height="20" align="absmiddle" alt="" />&nbsp;shadcn/ui&nbsp;&nbsp;·&nbsp; <img src="https://github.com/mui.png" width="20" height="20" align="absmiddle" alt="" />&nbsp;Base UI&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/reacthookform" width="20" height="20" align="absmiddle" alt="" />&nbsp;React Hook Form&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/zod" width="20" height="20" align="absmiddle" alt="" />&nbsp;Zod&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/axios" width="20" height="20" align="absmiddle" alt="" />&nbsp;Axios&nbsp;&nbsp;·&nbsp; <img src="https://github.com/ueberdosis.png" width="20" height="20" align="absmiddle" alt="" />&nbsp;TipTap&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/codemirror" width="20" height="20" align="absmiddle" alt="" />&nbsp;CodeMirror&nbsp;&nbsp;·&nbsp; <img src="https://github.com/dnd-kit.png" width="20" height="20" align="absmiddle" alt="" />&nbsp;dnd kit&nbsp;&nbsp;·&nbsp; <img src="https://github.com/recharts.png" width="20" height="20" align="absmiddle" alt="" />&nbsp;Recharts&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/datefns" width="20" height="20" align="absmiddle" alt="" />&nbsp;date-fns&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/lucide" width="20" height="20" align="absmiddle" alt="" />&nbsp;Lucide&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/vitest" width="20" height="20" align="absmiddle" alt="" />&nbsp;Vitest&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/testinglibrary" width="20" height="20" align="absmiddle" alt="" />&nbsp;Testing Library&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/eslint" width="20" height="20" align="absmiddle" alt="" />&nbsp;ESLint&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/prettier" width="20" height="20" align="absmiddle" alt="" />&nbsp;Prettier

### Backend

<img src="https://cdn.simpleicons.org/nodedotjs" width="20" height="20" align="absmiddle" alt="" />&nbsp;Node.js 26&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/typescript" width="20" height="20" align="absmiddle" alt="" />&nbsp;TypeScript&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/express/000000/ffffff" width="20" height="20" align="absmiddle" alt="" />&nbsp;Express 5&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/prisma/000000/ffffff" width="20" height="20" align="absmiddle" alt="" />&nbsp;Prisma 6&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/postgresql" width="20" height="20" align="absmiddle" alt="" />&nbsp;PostgreSQL&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/zod" width="20" height="20" align="absmiddle" alt="" />&nbsp;Zod&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/jsonwebtokens/000000/ffffff" width="20" height="20" align="absmiddle" alt="" />&nbsp;JWT&nbsp;&nbsp;·&nbsp; <img src="https://github.com/expressjs.png" width="20" height="20" align="absmiddle" alt="" />&nbsp;Multer&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/vercel/000000/ffffff" width="20" height="20" align="absmiddle" alt="" />&nbsp;Vercel Blob&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/pino" width="20" height="20" align="absmiddle" alt="" />&nbsp;Pino&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/swagger" width="20" height="20" align="absmiddle" alt="" />&nbsp;Swagger UI&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/vitest" width="20" height="20" align="absmiddle" alt="" />&nbsp;Vitest&nbsp;&nbsp;·&nbsp; <img src="https://cdn.simpleicons.org/docker" width="20" height="20" align="absmiddle" alt="" />&nbsp;Docker Compose

## Architecture

```mermaid
flowchart LR
    B[Browser] --> F["React SPA<br/>(Vite)"]
    F -- "/api/v1, httpOnly cookie" --> A["Express API<br/>routes → services"]
    A -- Prisma --> DB[(PostgreSQL)]
    A --> S["Media storage<br/>local disk / Vercel Blob"]
    C["@remindme/contracts<br/>shared Zod schemas"] -.-> F
    C -.-> A
```

- **npm workspaces monorepo:** `frontend`, `backend` and `packages/contracts`.
- **One source of truth for the wire format:** `@remindme/contracts` holds Zod schemas and the DTO types inferred from them. The frontend and backend both import them as TypeScript source, with no build step and no duplicated types.
- **Modular monolith backend:** each domain module has thin routes (validate → service → JSON) and a service that owns the business logic and maps database rows to DTOs. Routes are nested the same way as the data: `/categories/:id/topics/:id/entities/...`.
- **Feature-based frontend:** thin file-based routes render pages from `features/<domain>/`, each with its own API functions, one TanStack Query hook per file, form schemas and components.

More detail: [backend architecture](backend/docs/ARCHITECTURE.md), [frontend architecture](frontend/docs/ARCHITECTURE.md).

## AI-assisted development

**Agents propose, pipelines verify, humans decide.** The project is built with Claude Code, set up as a small team:

- **Orchestrator** (the main session) plans each task I start with `/task`. It first checks my description against the code and asks about any gaps in one round, recording the answers in a plan file. Then it writes short briefs: goal, files to read, files not to touch, and a command that proves the task is done.
- **`builder`** agents write the code; independent briefs run in parallel. The orchestrator re-runs each "done when" command itself before accepting.
- **`reviewer`** checks the finished changes against the briefs and the plan.
- **Skills** handle the git routine: cut a branch from the latest `dev`, draft the commit, push the branch. Commits and pushes happen only on my click.
- **Hooks** format and lint every file an agent edits, so style rules are enforced, not remembered.

Details: [orchestrator workflow](docs/orchestrator.md), [agentic CI/CD plan](docs/agentic-cicd-plan.md).

## Quality and CI/CD

Vitest covers auth and card forms, the Player, score, contracts, pagination, daily activity and the storage driver (64 frontend, 17 backend tests).

```mermaid
%%{init: {'flowchart': {'nodeSpacing': 20, 'rankSpacing': 30, 'padding': 6}}}%%
flowchart TD
    FB["Feature branch"] --> PR["PR into dev"]
    PR --> Q["quality: typecheck, lint, format, 81 tests, build"]
    PR --> M["migrations: fresh Postgres, drift, seed x2"]
    Q --> G["Both checks green?"]
    M --> G
    G -->|"yes"| SM["Squash merge"]
    G -->|"no"| BLK(["Merge blocked by ruleset"])
    SM --> VD["Deploy: migrate, build, smoke test, promote to production"]
```

A failed smoke test before the promote stops the release; rollback is a manual workflow, see the [production runbook](docs/runbook.md).

## Getting started

Prerequisites: Node.js 26 and Docker.

1. Clone and install (from the repo root only):

   ```bash
   git clone https://github.com/roman-ua89/remindme.git
   cd remindme
   npm install
   ```

2. Create the env files. The defaults work for local development; set your own `JWT_SECRET` (16+ characters):

   ```bash
   cp backend/.env.example backend/.env
   cp frontend/.env.example frontend/.env
   ```

3. Start PostgreSQL, apply migrations and seed:

   ```bash
   docker compose -f backend/docker-compose.yml up -d
   npm run db:migrate
   npm run db:seed:base
   npm run db:seed:dev
   ```

4. Run the backend and the frontend in two terminals:

   ```bash
   npm run dev:backend
   npm run dev:frontend
   ```

Open http://localhost:5173 and log in as `admin@remindme.local` / `admin12345` (development seed only). Swagger UI is at http://localhost:3000/api/docs.

Run every check CI runs with `npm run ci`.

## Project structure

```text
remindme/
├── frontend/              React SPA
│   ├── src/routes/        file-based routes (thin)
│   ├── src/features/      one folder per domain: api, queries, schemas, components
│   └── docs/              product spec, architecture, wireframes
├── backend/               Express API
│   ├── src/modules/       one folder per domain: routes + service
│   ├── src/lib/           errors, ownership, storage, daily activity
│   └── prisma/            schema, migrations, seeds
├── packages/contracts/    shared Zod schemas and DTO types
├── docs/                  CI/CD plan, production runbook, orchestrator workflow, progress log
├── .claude/               agents, skills and hooks for Claude Code
└── .github/workflows/     CI, deploy and rollback workflows
```

## Documentation

- [Product spec](frontend/docs/PRODUCT.md): what the app does and how it behaves
- [Frontend architecture](frontend/docs/ARCHITECTURE.md) and [tech stack](frontend/docs/TECH_STACK.md)
- [Backend architecture](backend/docs/ARCHITECTURE.md) and [data flows](backend/docs/DATA-FLOWS.md)
- [Data model](frontend/docs/DATABASE.md)
- [Authentication](frontend/docs/AUTH.md)
- [Player](frontend/docs/PLAYER.md)
- [Wireframes](frontend/docs/WIREFRAMES.md)
- [Agentic CI/CD plan](docs/agentic-cicd-plan.md)
- [Production runbook](docs/runbook.md)
- [Decisions log](docs/agile/decisions.md)

<!-- TODO: Roadmap: add your next items -->

## Author

**Roman Melnychenko**: [GitHub](https://github.com/roman-ua89) · <!-- TODO: LinkedIn link -->

<!-- TODO: one line on why you built RemindMe -->

<!-- TODO: licence, once a LICENSE file is added -->

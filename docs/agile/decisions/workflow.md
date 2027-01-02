# Decisions: workflow

Choices that still hold, and why. When a decision changes, replace its entry; don't add a second one.

## Deploys

- **No staging:** a push to `dev` that passes CI goes straight to production. The pipeline deploys it with `--skip-domain`, smoke-tests it, then promotes it. The `prod` branch is never committed to; the pipeline fast-forwards it to the deployed commit, so it shows what is live.
- **Pause:** the repo variable `PROD_AUTO_DEPLOY=false` stops deploys on merge. A manual run always deploys.
- **Hosting region:** the functions (`regions` in `vercel.json`) and the database (Neon `eu-central-1`) both run in Frankfurt to speed up API calls from Europe, and they must move together. No Vercel Pro, Cloudflare or VPS for now.
- **Backend layout:** the backend is a Vercel Service (`services.backend` in `vercel.json`, entrypoint `src/app.ts`). The project's framework setting is `services`, which `vercel.json` cannot override, so without the `services` block `vercel build` fails with MISSING_SERVICES.
- **Function entry:** `src/app.ts` builds the app once per function instance and retries a failed start-up on the next request. `src/server.ts` is the local `app.listen()` entry.
- **Migrations in CI:** the `migrations` job sets `DIRECT_URL` to the same value as `DATABASE_URL`, because `directUrl` in `schema.prisma` makes `prisma migrate deploy` fail without it. The Prisma engines for Vercel come from `binaryTargets`; driver adapters were not evaluated.
- **CI job timeouts:** `timeout-minutes` goes on each job in `ci.yml` that runs steps, not on the `ci` caller job in `pipeline.yml`, because actionlint rejects it on a job that calls a reusable workflow with `uses:`.
- **Node:** 26 is the project version: `.nvmrc` (CI reads it) and `engines.node` `^26.0.0` in the root and backend `package.json`. The Vercel project's Node setting stays at 26 too.

## Merging and history

- **Merging to dev:** changes reach `dev` only through a PR. The `protect-dev` ruleset requires the PR, green `ci / quality` and `ci / migrations` checks, 0 approvals and no bypass, and it blocks deletion and non-fast-forward pushes, so direct pushes fail for the owner too. PRs are squash-merged, and `create-branch` reads the next task number from the last commit's subject.
- **Merge owner:** the merge is the human's deploy decision, so agents never merge.
- **History:** published history is kept as it is, so no force-push to `dev` or `prod` and no rewrite, including an old rotated API key that is still in early commits. Commits and PRs are the history; there is no progress log.

## Tooling

- **Lint scope:** root `lint` covers the frontend only, because the backend has no ESLint config, and adding one needs devDependencies and a `package-lock.json` change.
- **Backend Prettier:** backend's `format` and `format:check` call `prettier`, which backend does not declare. It resolves by hoisting from frontend's devDependencies, so frontend keeps `prettier` while backend depends on it.
- **Prettier ignores:** frontend `docs/` (Markdown and SVG) is excluded from the `format` and `check` scripts. `src/routeTree.gen.ts` is in `frontend/.prettierignore`, because the TanStack route generator rewrites it in its own style on every run.
- **Local CI skip:** `npm run ci` is skipped only when every changed file is a `.md` in the repo root, `docs/`, `.claude/`, `.cursor/` or `backend/docs/` (the check in `.claude/agents/builder.md`). GitHub CI still runs on every PR, because skipping it by path would leave its required checks pending and block the merge.

## Agents

- **Orchestrator:** `/task` runs in the main session, not as a subagent, because subagents cannot spawn `builder` or `reviewer` or show the user dialogs.
- **Helper skills and agents:** they say "only inside /task" in their descriptions and do not set `disable-model-invocation`, which would stop `/task` from calling them.

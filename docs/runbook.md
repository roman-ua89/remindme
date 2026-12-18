# Production runbook

What to do when production misbehaves, and how the deploy pipeline is operated. Commands run from the repo root with `gh` and `vercel` logged in.

| | |
|---|---|
| Production | https://remindme-app-desktop.vercel.app |
| What's live | `curl -s https://remindme-app-desktop.vercel.app/api/v1/health` → `{"status":"ok","commit":"<sha>"}` |
| Last deployed commit in git | the `prod` branch (moved only after a deploy passes its smoke tests) |
| Deploys | `.github/workflows/pipeline.yml`, job `deploy`: every green merge into `dev` |
| Rollback | `.github/workflows/rollback.yml` (manual only) |

## Something is wrong in production: decide first

1. **Is it this deploy?** Compare the health commit with the merge you suspect. If production broke right after a merge, roll back (below): it takes seconds and needs no code. Only **one step back** is possible (Hobby plan): if the bad change is older than the last deploy, fix forward instead.
2. **Is it a fix you can ship fast?** A small, obvious fix can go through a normal PR instead: CI, merge, and the pipeline deploys it (about 10 minutes).
3. **Is it the database?** A rollback does **not** undo migrations. The previous deployment keeps working only because migrations are backward-compatible (add first, remove in a later deploy). A broken migration needs a forward fix in a new migration, not a rollback.

## Roll back

Rollback is a human decision, so the workflow only runs when started by hand.

**Hobby plan limit: one step back only.** Vercel rolls back only to the *previous production deployment*: the one that served the domain before the current one (a staged deployment that was never promoted doesn't count). Any older target fails with `To rollback further than the previous production deployment, upgrade to pro. (402)`, before anything changes. To get further back, revert the bad commits in a PR and let the pipeline deploy that, or upgrade to Pro. After one rollback, rolling back again isn't possible either: undo it first (below).

**1. Pick a known-good deployment.** Every green pipeline run passed both smoke tests. This lists their deployments, newest first:

```bash
gh run list --workflow pipeline --branch dev --status success --limit 10 --json databaseId,headSha,createdAt \
  --jq '.[] | "\(.databaseId) \(.headSha[0:7]) \(.createdAt)"' |
while read -r id sha at; do
  url=$(gh run view "$id" --log 2>/dev/null | grep -m1 -oE 'Deployed to https://[^ ]+' | cut -d' ' -f3)
  if [ -n "$url" ]; then echo "$sha  $at  $url"; fi
done
```

The first line is what's live now; the **second line is the only valid target** (see the limit above). Check it with `vercel inspect remindme-app-desktop.vercel.app` (`url` field) if you're unsure what's live. Don't pick a URL from the Vercel dashboard: staged deployments whose smoke test failed (failure drills, blocked deploys) are listed there as production deployments too, and they aren't rollback targets.

**2. Roll back:**

```bash
gh workflow run rollback --ref dev -f deployment_url=https://remindme-<id>-romans-projects-e18742f0.vercel.app
gh run watch "$(gh run list --workflow rollback --limit 1 --json databaseId --jq '.[0].databaseId')"
```

The workflow points the production domain at that deployment (`vercel rollback`), smoke-tests the domain (no commit check, no deep-link check: older deployments may predate the SPA fallback), and writes a before/after summary on the run page. It shares one queue with the pipeline (see [One queue](#one-queue-for-deploys-and-rollbacks)): don't start a manual deploy while it waits.

**3. Check:** the health commit is the target's commit.

**After a rollback:**

- Vercel stops moving the domain on its own until the next promote. That's expected: the pipeline always promotes explicitly.
- The `prod` branch is **not** moved back (the ruleset only allows fast-forwards). Until the next deploy it is ahead of what's live; the health endpoint is the truth.
- Fix the problem in a PR. Its merge deploys and promotes, which also ends the rolled-back state.

## Undo a rollback (go back to the latest `dev`)

```bash
gh workflow run pipeline --ref dev
```

This deploys `dev` again and promotes it after the smoke tests.

## One queue for deploys and rollbacks

Pipeline runs on `dev` (merges and manual runs) and rollback runs share one GitHub concurrency group:

- One run at a time; a running deploy or rollback is never cancelled.
- **Only one run can wait.** Starting another while one waits **cancels the waiting one** (its conclusion is *cancelled*, with no jobs). So: start the next thing only after the previous one finished, and if a run you need shows *cancelled*, start it again.
- A PR's own CI runs in its own queue and isn't affected.

## Pause automatic deploys

Merges into `dev` then still run CI but don't deploy:

```bash
gh variable set PROD_AUTO_DEPLOY --body false   # pause
gh variable delete PROD_AUTO_DEPLOY             # resume (unset = deploy on merge)
```

While paused, deploy by hand with `gh workflow run pipeline --ref dev` (a manual run always deploys).

## Manual deploy

```bash
gh workflow run pipeline --ref dev
gh run watch "$(gh run list --workflow pipeline --branch dev --limit 1 --json databaseId --jq '.[0].databaseId')"
```

Same steps as a merge: migrate, build, deploy without traffic, smoke, promote, smoke, move `prod`.

**Failure drill:** `gh workflow run pipeline --ref dev -f smoke_expect_sha=0000000` must fail at "Smoke test the new deployment" and leave production and `prod` unchanged.

## When a deploy fails

The deploy job stops at the first failing step; nothing after it runs. Before "Promote", production is untouched.

| Failed step | Usually | Look at |
|---|---|---|
| Check required secrets | a `production` environment secret is missing or `DIRECT_URL` isn't a `postgres://` URL | `gh secret list --env production` |
| Migrate production database | a migration failed on real data, or `DIRECT_URL` is wrong | the step log; Neon console |
| Build | build error not caught by CI (Vercel-specific) | the step log |
| Smoke test the new deployment | the new deployment is broken; production still serves the old one | the smoke reason in the log, then the runtime logs below |
| Smoke test production | the promoted deployment is broken on the real domain: **roll back** | same |
| Move prod to the deployed commit | `prod` isn't an ancestor of the commit | `git log origin/prod..origin/dev` |

## Logs

| What | Where |
|---|---|
| Pipeline and rollback runs | `gh run list`, `gh run view <id> --log-failed`, or GitHub → Actions |
| Backend runtime (function errors, startup crashes) | `vercel logs --deployment <url>`: the last 30 minutes on the Hobby plan, so check soon after the failure. Call the URL first (`vercel curl /api/v1/health --deployment <url>`) to produce a fresh log line |
| A protected deployment URL | `vercel curl <path> --deployment <url>` (passes Deployment Protection) |
| Which deployment serves the domain | `vercel inspect remindme-app-desktop.vercel.app` (`url` field) |
| Database | Neon console (open it from Vercel → Storage) |

## Secrets and settings

| Where | What | Notes |
|---|---|---|
| GitHub, `production` environment | `VERCEL_TOKEN`, `VERCEL_AUTOMATION_BYPASS_SECRET`, `DIRECT_URL` | only jobs on `dev` can read them. `DIRECT_URL` is the direct (non-pooled) Neon URL; update it if the Neon password changes |
| GitHub, repo variable | `PROD_AUTO_DEPLOY` | only exists while deploys are paused |
| Vercel, function region | `"regions": ["fra1"]` in `vercel.json` (Frankfurt) | must stay next to the database (Neon `eu-central-1`). Check where a request ran: the second segment of the `x-vercel-id` response header (`arn1::fra1::...`) |
| Vercel, Production env | runtime config (`DATABASE_URL`, `JWT_SECRET`, `STORAGE_DRIVER`, `MAIL_DRIVER`, `RESEND_API_KEY`, `APP_URL`, …) | applied when a deployment is created: after changing one, redeploy. *Sensitive* values can't be read back, not even by `vercel pull` |

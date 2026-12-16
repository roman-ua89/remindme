# Plan: move backend and database to Frankfurt

Status: **not started** (written 2026-12-16, start planned for 2026-12-17). Tick the steps as they are done.

## Why

The app feels slow from Europe: functions and database are both in the US, so every API call crosses the Atlantic. Upgrading to Vercel Pro would not change that.

| | Now | Target |
|---|---|---|
| Vercel Functions | `iad1` (Washington) | `fra1` (Frankfurt) |
| Neon Postgres | `us-east-1` (Virginia) | `eu-central-1` (Frankfurt) |
| Plans | Hobby + Neon free | unchanged, $0 |

The two must move together. Functions in Frankfurt with the database in Virginia would make **every query** cross the ocean.

Measured on 2026-12-16 against `/api/v1/health` (no database access): 2.22 s first call, then 0.70 s, 0.48 s, 0.30 s. Frontend HTML: 0.92 s.

## Time

About 30–45 minutes. Phase 2 is the sensitive 10–15 minutes. Phase 1 can be done any time before it. Add 15–30 minutes if the Neon integration makes the env var swap difficult. Recent production deploys took 2–4 minutes each.

## Phase 1: prepare (production unaffected)

- [ ] **1. Claude: pause auto-deploy.** Must happen before the PR in step 2 is merged, otherwise the merge deploys the backend to Frankfurt while the database is still in the US.

  ```bash
  gh variable set PROD_AUTO_DEPLOY --body false
  ```

- [ ] **2. Claude: open a PR** that adds `"regions": ["fra1"]` to the root `vercel.json` and updates `docs/runbook.md`. **Roman merges it.** Nothing deploys yet. The project uses `services` in `vercel.json`, so that the region really applies is verified in step 8.
- [ ] **3. Roman: create a new free Neon database** in Frankfurt (Vercel → Storage), same Postgres major version as the old one. Don't connect it to the project yet.
- [ ] **4. Claude: take the "before" timings** of production: health endpoint, plus a few logged-in requests that hit the database (the health endpoint doesn't).

## Phase 2: switch (quiet hour, steps back to back)

Anything saved in the app between the start of step 5 and the end of step 7 is lost.

- [ ] **5. Claude: copy the data.** `pg_dump` is not installed locally, so everything runs in a `postgres` Docker image (Docker must be running). Roman first creates `~/.remindme-eu-move.env`, outside the repo, with the **direct (unpooled)** connection strings of both databases, unquoted. They are never pasted into chat or committed:

  ```
  OLD_DIRECT_URL=postgresql://...us-east-1.aws.neon.tech/neondb?sslmode=require
  NEW_DIRECT_URL=postgresql://...eu-central-1.aws.neon.tech/neondb?sslmode=require
  ```

  Copy (replace `17` with the Postgres major version of the Neon databases, here and in the next command):

  ```bash
  docker run --rm --env-file ~/.remindme-eu-move.env postgres:17 bash -c 'set -o pipefail; pg_dump -Fc -d "$OLD_DIRECT_URL" | pg_restore -v --no-owner --no-privileges -d "$NEW_DIRECT_URL"'
  ```

  Then compare row counts for every table in `public`, including `_prisma_migrations`. It must print `identical`:

  ```bash
  docker run --rm --env-file ~/.remindme-eu-move.env postgres:17 bash -c 'set -eo pipefail; q="SELECT table_name, (xpath('"'"'/row/c/text()'"'"', query_to_xml(format('"'"'SELECT count(*) AS c FROM public.%I'"'"', table_name), false, true, '"'"''"'"')))[1]::text FROM information_schema.tables WHERE table_schema = '"'"'public'"'"' AND table_type = '"'"'BASE TABLE'"'"' ORDER BY 1"; old=$(psql "$OLD_DIRECT_URL" -At -c "$q"); new=$(psql "$NEW_DIRECT_URL" -At -c "$q"); echo "$new"; if [ "$old" = "$new" ]; then echo identical; else diff <(echo "$old") <(echo "$new"); fi'
  ```

- [ ] **6. Roman: point the credentials at the new database.**
    - Vercel, Production env: `DATABASE_URL` (pooled) and `DIRECT_URL` (direct). The current ones belong to the Neon integration, so this probably means disconnecting the old resource from the project and connecting the new one. Disconnect only, **don't delete the old database**. Check that `DIRECT_URL` exists afterwards: the integration names its own variable `DATABASE_URL_UNPOOLED`.
    - GitHub, `production` environment: the `DIRECT_URL` secret. **If this is missed, migrations and the seed keep running against the old database.**

  The live deployment is not affected yet: env vars are applied when a deployment is created.

- [ ] **7. Claude: deploy manually.** A manual run deploys even while auto-deploy is paused. It migrates, deploys, smoke-tests, then promotes.

  ```bash
  gh workflow run pipeline --ref dev
  ```

  In the "Migrate production database" log, confirm the datasource host contains `eu-central-1`.

- [ ] **8. Both: verify.**
    - the **function** region in `x-vercel-id` is `fra1`. The first segment is the edge the request entered through (can be `fra1` already today), the second is where the function ran: `arn1::iad1::...` before, `arn1::fra1::...` after
    - log in
    - open a card with an image
    - press Done in the Player and check that it persists after a reload

## Phase 3: finish

- [ ] **9. Claude: take the same timings as in step 4**, then turn auto-deploy back on.

  ```bash
  gh variable delete PROD_AUTO_DEPLOY
  ```

- [ ] **10. Roman: delete the US database** after 1–2 weeks without problems.

## If something goes wrong

- **Before promotion** (steps 5–7 fail): production is still on the old deployment and the old database.
- **After promotion**: roll back to the previous deployment (see `docs/runbook.md`), which has the old region and the old database baked in. Data saved in Frankfurt after the switch won't be in the old database.
- **In both cases, before any further deploy** (manual run, "Undo a rollback", fix PR): restore the old env vars and the GitHub `DIRECT_URL`, **and revert the step 2 PR**. `"regions": ["fra1"]` is already on `dev`, so otherwise the next deploy puts the functions in Frankfurt against the US database. Keep auto-deploy paused until all of that is done.
- On Hobby, rollback goes **one deployment back only**, so keep auto-deploy paused until step 8 has passed. Another deploy would remove the US deployment as a rollback target.

## Notes

- Images stay in Vercel Blob; their URLs don't change.
- Cold starts (Vercel and Neon scale-to-zero) will still exist after the move.
- Buying a domain is independent of this plan.

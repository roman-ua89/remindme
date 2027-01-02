# Decisions: backend

Choices that still hold, and why. When a decision changes, replace its entry; don't add a second one.

## Visibility

- **Topic visibility:** a topic stores no visibility. It is `excluded` only when it has at least one card and all of its cards are excluded, so turning one card on makes the topic visible again.
- **Topic toggle:** `PATCH .../topics/:id/visibility` writes the same visibility to every card of the topic, so turning the topic on makes every card visible.
- **Visibility endpoints:** card visibility has its own `PATCH .../entities/:id/visibility`, like `/marker`, so a toggle does not bump `editedAt`.

## Memory and the Player

- **Memory state:** `memoryState` is stored on the card and changes only when the card is answered, never with time. The rules live in `lib/memory-state.ts`; the migration applies the same rules once to existing cards.
- **Series:** a series under 3 days is due on its day 3, and a series of 3 to 6 days on its day 7. At 7 days the card is Memorized and due 30 days after that answer.
- **Not yet:** it ends the series and makes the card due the day after its stored `lastRevisedOn`, not after the request's day, so an answer from an earlier timezone cannot bring it back too soon.
- **Daily claim:** a card counts as recalled once per local day. Its first answer of the day claims it with one conditional update on `lastRevisedOn`, which only moves forward, so two tabs cannot earn two drops and a timezone change cannot earn a second one.
- **Counters:** `revisedCount` and the day's `revisedCount` still grow on every press, so the "Recalled" chart can show more than the drops.
- **Pack order:** `pickPack` in `lib/player-order.ts` picks each pack from the dates of every eligible card in the scope. The first place is kept for the oldest new card only when the limit is above 1, so a one-card pack still prefers forgotten and due cards.
- **Pack shuffle:** the picked cards are shuffled inside the pack, and the order only decides which cards get in. The server keeps no round state; the client sends `excludeEntityIds`.
- **Player scope `all`:** it covers only the user's own cards, also for an admin with `content:manage_any`. The category, topic and card scopes do not restrict admins that way.
- **Drops:** one drop is one card recalled. The score is the sum of `user_daily_activity.recalled_count` over all days, with no start date, today included. `GET /activity/score` (in the `activity` module, which owns that table) returns that sum, and today's count for the `X-Timezone` day as `earnedToday`.
- **Levels:** drop totals of 0, 1, 10, 30, 70 and 150 open levels 1 to 6 (`LEVEL_DROPS` in `@remindme/contracts/score`). Nothing is subtracted, so the tree never shrinks.
- **Counts:** counts by memory state (on categories, topics and `GET /stats/library`) include only included cards, while card totals include hidden ones, so a row can show "1 of 5 memorized" beside "6 cards".
- **Home check:** `includedEntitiesCount` decides "no card to revise" on Home, because hidden cards are never dealt in the Player.

## Onboarding and the first card

- **Onboarding flags:** `users.first_entity_created_at` and `users.player_opened_at` are set once and never cleared, not even when the library is emptied, so each tip shows only once.
- **Flag owner:** the first-card flag goes to the library owner, not the requester, so an admin adding to someone else's topic does not mark their own account.
- **First card:** `POST /entities/first` creates the category, topic and card in one transaction when the user has no topic. Otherwise it uses the user's earliest topic (`createdAt`, then `id`; own rows only, also for an admin) and ignores the names sent. A category without topics does not count as a target, so both are created.
- **First-card lock:** the request locks the user row, so parallel first saves cannot create two categories. `GET /entities/first` only names the target for the page; nothing is created until the save.

## Feedback

- **Storage:** every message is stored in the `feedback` table. A guest must send an email; a signed-in user's account email is used, and any email in the body is ignored.
- **Context fields:** page, app version, user agent and screen size are kept for Bug messages only. `POST /feedback` allows 5 per hour per IP.
- **Limits:** the subject is 3 to 80 and the message 5 to 2000 characters after trimming. The limits are constants in `@remindme/contracts/feedback`, shared by the API schema and `canSendFeedback`, which the Send buttons use.
- **Admin mail:** nothing emails admins about new messages.
- **Replies:** a reply is claimed in the database before the email goes out, so two admins cannot both send one, and a failed email releases the claim. The email is written in the page language stored with the message; there is no audit log.

## Storage and media

- **Driver:** Vercel Blob in production and local disk in development; no S3. `STORAGE_DRIVER` defaults to `local`, so the Vercel production environment must set `STORAGE_DRIVER=vercel-blob`, or startup tries to create `./uploads` on the read-only filesystem.
- **Blob URLs:** with `vercel-blob` the blob URL is stored as the `storageKey`, so `mediaUrl` returns absolute keys unchanged and the files route redirects to them. `storage.ensureReady()` runs at the start of `createApp()`.
- **Media deletion:** deleting a card removes its media files (`deleteMediaAssetsIfUnreferenced`), and deleting an account removes all of the user's. Replacing a block's image, or deleting a topic or category, leaves the files in storage.

## API and config

- **Health:** `GET /api/v1/health` returns `{ status, commit }`, with `commit` from `APP_COMMIT_SHA` (default `local`), and the deploy smoke test reads it. The root `/health` stays as it is.
- **CORS:** `cors()` is mounted only when `CORS_ORIGIN` is set, because `cors` treats an unset origin as `*`. Production is same-origin, so it needs no CORS.
- **DIRECT_URL:** optional in `env.ts`, because the app reads only `DATABASE_URL`. The Prisma CLI reads `DIRECT_URL`, and `schema.prisma` still requires it for migrations.

## Database

- **Column removal:** migrations must keep the previous deploy working, because a merge migrates production before the new code is live (`docs/runbook.md`). A column is removed in two steps: code stops using it, then a later deploy drops it.
- **Seeds:** `db:seed:base` and `db:seed:dev` are separate, with no combined `db:seed`, so no single command creates the dev admin in production. `seed-dev` refuses `NODE_ENV=production` and stops when the `admin` role is missing.

## Tests

- **Integration tests:** files named `*.integration.test.ts` need a real database and run with `npm run test:integration`, so `npm test` and `npm run ci` stay database-free. CI runs them in the `migrations` job, against a migrated and seeded Postgres.
- **Integration data:** the files run one at a time on a shared database, and each creates and removes its own uniquely named rows, so they can run on the dev database.

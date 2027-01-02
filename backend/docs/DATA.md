# Backend data

How the API changes PostgreSQL data: one row per write operation, the rules of the card answers, design decisions and business rules. Tables, columns, types and indexes are in [prisma/schema.prisma](../prisma/schema.prisma), the source of truth, and are not repeated here. Request flow and module layout are in [ARCHITECTURE.md](./ARCHITECTURE.md). Sessions, guards and auth error texts are in [docs/auth.md](../../docs/auth.md).

## 1. Conventions

- Writes go through Prisma. Raw SQL appears only in the rate-limit counter (`lib/rate-limit.ts`, an atomic increment-or-reset) and in the row lock of `createFirstEntity`.
- **Tx** in the tables means `prisma.$transaction`. **No** means each statement stands alone, so a failure midway can leave the earlier writes in place.
- `updated_at` is set by Prisma on every update and `created_at` by default. The rows don't repeat them.
- Day values (`last_revised_on`, `recalled_since`, `next_on`, `activity_date`) are the user's local calendar day from the `X-Timezone` header (`resolveActivityDate` in `lib/daily-activity.ts`). A missing or invalid zone means UTC.
- `position` on categories, topics and cards is maximum + 1, with no lock and no unique index (only a plain index). Two creates at the same moment in one parent can get the same position, and the list order between them is then undefined.

## 2. Design decisions

- **Ownership sits on `categories` only.** Topics and cards get their owner through the FK chain. One column has to stay right, and the ownership joins stay short.
- **No constructor table.** The card editor is a page. A card is its title plus up to 20 ordered `entity_blocks`.
- **Block payloads.** Text, code, link and list options are JSON in `content_json`. List rows are normalized in `list_block_rows`, so a long list doesn't bloat its block row. The editor's "+" adds a row there, never a block. An image is a `media_assets` row that the block points to; the bytes never go into the database.
- **Counters on the card, history per day.** `entities.revised_count` and `skipped_count` are lifetime totals. `user_daily_activity` keeps each user's counts per local day, for the Home chart and the drops. A new daily metric is a new counter column with default 0 there. The history belongs to the user, so deleting cards doesn't change it.
- **No Player session tables.** The pack and the round live in the browser ([PLAYER.md](../../frontend/docs/PLAYER.md)). The Player writes its answers and the card marker (section 3.3), and the first-open flag and time (section 3.4).
- **Memory is stored, not computed from the clock.** Each answer writes `memory_state` and `next_on`. The pack order reads them from the row, and the index `(topic_id, visibility, memory_state)` serves the memory counts. A break never changes a card's state.
- **Drops are summed, not stored.** The score is the sum over `user_daily_activity`. The rules are in [score-progression.md](../../docs/score-progression.md).
- **Rate limits live in Postgres.** The database clock sets the windows. The limits and counting rules are in [auth.md section 7](../../docs/auth.md#7-rate-limits).
- **Email tokens are stored as SHA-256 hashes.** A database read can't give a working link. Lifetimes are in [auth.md section 1](../../docs/auth.md#1-session).
- **Feedback keeps its reply on the same row.** One row per message, no audit log. Messages outlive their sender: `user_id` and `replied_by_id` become NULL when the account is deleted.
- **A new role needs no schema change.** Add rows to `roles` and `role_permissions` (see section 10).

## 3. Write operations

Route paths are under `/api/v1`. Services are in `backend/src/modules/<module>/`.

### 3.1 Auth and account

Behaviour of these flows (who may call them, what the user sees) is in [docs/auth.md](../../docs/auth.md). The rows below say what each one writes.

| Operation | Tables and columns written | Tx | Trap |
|---|---|---|---|
| **Register** `POST /auth/register` | `users` INSERT: `email` (lower-cased), `password_hash`, `display_name`, `language` (from the body, else `uk`). `user_roles` INSERT: role `user`. `email_verification_tokens` INSERT: `token_hash`, `expires_at` +24 h. | Atomic nested create, no `$transaction` | Two sign-ups with one email both pass the lookup. The unique index rejects the later one (P2002), answered as 409. The link mail goes out after the response; a failed send is only logged, and the account stays unverified. |
| **Forgot password** `POST /auth/forgot-password` | `password_reset_tokens` INSERT: `user_id`, `token_hash`, `expires_at` +1 h | No, in a background task | The answer comes before the lookup. An unknown or inactive email gets no row and the same answer. |
| **Reset password** `POST /auth/reset-password` | `password_reset_tokens` UPDATE `used_at`: this token first (the claim), then every unused token of the user. `users` UPDATE `password_hash`, `token_version` +1, `email_verified_at` (only while NULL). | Yes | The claim (`WHERE used_at IS NULL`) lets only one of two racing requests save a password. The common-password check runs before the lookup, so a refused password leaves the link unused. The reset also verifies an unverified email. |
| **Verify email** `POST /auth/verify-email` | `email_verification_tokens` UPDATE `used_at`: the claim, then every unused token of the user. `users` UPDATE `email_verified_at` (only while NULL, so the first time is kept). | Yes | An already verified account answers 200 "already verified" before the used or expired check, and writes nothing. No session is started. |
| **Resend verification** `POST /auth/resend-verification` | `email_verification_tokens` INSERT | No, in a background task | Only an active, unverified account gets a link. Older links are not spent: they work until they expire. |
| **Update profile** `PATCH /auth/me` | `users` UPDATE `display_name` (trimmed, at most 100 characters, NULL when empty), `updated_at` | No | `token_version` is not touched, so the session stays. |
| **Log out everywhere** `POST /auth/logout-all` | `users` UPDATE `token_version` +1 | No | Every JWT issued so far fails the `ver` check, this browser's included. The route also clears this browser's cookie. Plain logout (`POST /auth/logout`) writes nothing. |
| **Update settings** `PATCH /auth/me/settings` | `users` UPDATE `language` (only when sent), `updated_at` | No | No session change. Only `uk` or `en` is accepted, and an empty body is 422. A guest's language choice is kept in the browser only. |
| **Request email change** `POST /auth/me/email-change` | `email_change_tokens` UPDATE `used_at` on every unused token of the user. INSERT: `token_hash`, `new_email` (lower-cased), `expires_at` +24 h. | Yes | Checks run in this order: current password (422 on `currentPassword`), same address (409), address taken (409). `users.email` changes only when the new link is opened. The mail goes to the new address after the response. The account's limit of 5 an hour counts every attempt, wrong passwords included. |
| **Resend email change** `POST /auth/me/email-change/resend` | `email_change_tokens` UPDATE `used_at` on every unused token, then INSERT with the same `new_email` | Yes | With nothing pending: 404 and no write. Shares the account's limit of 5 an hour with the request. |
| **Cancel email change** `DELETE /auth/me/email-change` | `email_change_tokens` UPDATE `used_at` on every unused token | No | Answers 200 even when nothing is pending. |
| **Confirm email change** `POST /auth/confirm-email-change` | `email_change_tokens` UPDATE `used_at`: the claim, then every other unused token. `users` UPDATE `email` = `new_email`, `email_verified_at` = now (set again even if it was set before), `token_version` +1. | Yes | If another account took the address meanwhile, the unique index fails the update (P2002). The whole transaction rolls back, the link stays unused, and the answer is 409. A notice goes to the old address after the response. The route re-issues the cookie only when the browser is signed in as this user. |
| **Change password** `POST /auth/me/password` | `users` UPDATE `password_hash`, `token_version` +1, `updated_at`, only while `token_version` still equals the value read. `password_reset_tokens` UPDATE `used_at` on every unused token. | Yes | If the version moved (a parallel change already ended this session), nothing is written and the answer is 401. Check order: current password (422), same as the current one (422 on `newPassword`), common password (422), then hashing. A reset link requested before the change can't undo it. A notice goes to the account address after the response. |
| **Delete account** `DELETE /auth/me` | Batch: `topics` DELETE (all in the user's categories), `categories` DELETE, `users` DELETE. The user row cascades to `user_roles`, the three token tables, `media_assets` and `user_daily_activity`. `feedback.user_id` and `replied_by_id` become NULL. Stored files are removed after the commit. | Yes, a batch (`$transaction([...])`), not an interactive one | Topics go first, because `topics.category_id` is RESTRICT. The batch avoids the 5 s interactive timeout on large libraries. Refused with 409 for the last active admin. The typed email must match, case ignored. Other sessions fail on their next request, because the user row is gone. A failed file delete is logged and leaves an orphan file. Rate-limit buckets of the user stay until they expire. |
| **Update user (admin)** `PATCH /users/:id` | `users` UPDATE `is_active` and `display_name` (when sent). When `roleCodes` differ from the current set: `user_roles` DELETE all rows of the user, INSERT the new set, `token_version` +1. | Yes | An unknown role code gets 400. The same set of roles changes nothing. A role change ends the user's sessions, so the next sign-in puts the new roles into its token. |
| **Rate-limit hits** on login (per IP and per IP + email), register, forgot-password (per IP and per email), resend-verification, feedback submit, email change and its resend (per account), change password and delete account (per account) | `rate_limit_buckets` INSERT ... ON CONFLICT UPDATE: `hits` +1, or 1 when the window has ended; `reset_at` set when a window starts. On login, change password and delete account a successful attempt takes one hit back. About 1 in 100 increments also deletes the expired rows. | No, each statement is atomic | `key` is `<limiter>:<sha256 of the client key>`, so no raw email is stored. The limiters on public routes run before validation, so a bad body still counts. IPv6 addresses are grouped by /56. |

Email token cleanup is described in [auth.md section 1](../../docs/auth.md#1-session).

### 3.2 Categories and topics

| Operation | Tables and columns written | Tx | Trap |
|---|---|---|---|
| **Create category** `POST /categories` | `categories` INSERT: `user_id`, `name`, `position` = the user's maximum + 1 (0 when none) | No | No reorder API. After the last category is deleted, the next create gets its position again. |
| **Update category** `PATCH /categories/:categoryId` | `categories` UPDATE `name` | No | |
| **Delete category** `DELETE /categories/:categoryId` | `categories` DELETE | No | Refused with 409 when it has topics, checked first. The real guard is `topics.category_id` RESTRICT, which also stops a topic created between the check and the delete. |
| **Create topic** `POST /categories/:categoryId/topics` | `topics` INSERT: `category_id`, `name`, `position` = maximum + 1 in the category | No | |
| **Update topic** `PATCH /categories/:categoryId/topics/:topicId` | `topics` UPDATE `name` | No | |
| **Delete topic** `DELETE /categories/:categoryId/topics/:topicId` | `topics` DELETE | No | Refused with 409 when the topic has cards. The count and the delete are not in one transaction, so a card created in between is deleted with the topic (CASCADE), and its image files stay in storage. |
| **Set topic visibility** `PATCH .../topics/:topicId/visibility` | `entities` UPDATE `visibility` and `updated_at` on every card of the topic. `edited_at` untouched. `topics` is not written. | No | A topic's visibility is derived: it reads `excluded` when every card is excluded. An empty topic has no cards to change; the frontend disables the switch. |

### 3.3 Cards

| Operation | Tables and columns written | Tx | Trap |
|---|---|---|---|
| **Create card** `POST .../topics/:topicId/entities` | `entities` INSERT: `topic_id`, `title`, `recall_mode` (from the body, default true), `position` = maximum + 1 in the topic. `visibility` included, `memory_state` new, `next_on`, `edited_at` and `last_revised_on` NULL, counters 0. Blocks through `replaceBlocks` (section 6). `users` UPDATE `first_entity_created_at` on the library owner's row, only while NULL. | Yes | The flag goes to the owner of the library, not to the requester: an admin who adds a card to someone else's topic sets the owner's flag. More than 20 blocks is a 422 from the contract. Duplicate block positions are checked before the write (400). |
| **Create first card** `POST /entities/first` | Locks the requester's `users` row (`SELECT ... FOR UPDATE`). If the user has a topic, the earliest one (`created_at`, then `id`, across the user's categories) is used, and `categoryName` and `topicName` are ignored. Otherwise `categories` INSERT (`categoryName`, position maximum + 1) and `topics` INSERT (`topicName`, position 0). Then the card and its blocks as in Create card, and the same `first_entity_created_at` rule. | Yes | The lock makes a second first save wait and then see the topic the first save created, instead of creating a second category. It is the only explicit row lock in the code. `GET /entities/first` returns the same target and writes nothing. |
| **Update card** `PATCH .../entities/:entityId` | `entities` UPDATE `title`, `recall_mode`, `visibility` (only those sent), `edited_at` = now (always), `updated_at`. With `blocks` sent: `replaceBlocks`. | Yes | `edited_at` is set only here, by a Constructor save. Marker, visibility, Done and Skip leave it alone. |
| **Delete card** `DELETE .../entities/:entityId` | `entities` DELETE, which cascades to `entity_blocks` and `list_block_rows`. Then, for each image asset the card still had: if no block references it, the stored file is deleted and the `media_assets` row is deleted. | No | The file delete ignores its own failure, so a file can remain with no row. The card delete and the asset cleanup are separate steps, not one transaction. |
| **Done (revise)** `PATCH .../entities/:entityId/revise` | `entities`: `last_revised_on` (the claim); on a won claim also `recalled_since`, `memory_state`, `next_on`; always `revised_count` +1. `user_daily_activity` UPSERT: `revised_count` +1; on a won claim also `recalled_count` +1. | Yes | Every press counts in `revised_count`, but only the card's first Done of the local day gives a drop. Rules in section 5. |
| **Not yet (skip)** `PATCH .../entities/:entityId/skip` | `entities`: `last_revised_on` (the claim); `skipped_count` +1, `recalled_since` NULL, `memory_state` learning, `next_on` = `last_revised_on` + 1 day. `user_daily_activity` UPSERT: `skipped_count` +1. | Yes | It runs even when the card was already answered that day: it still ends the series and moves `next_on` to tomorrow. Rules in section 5. |
| **Set card marker** `PATCH .../entities/:entityId/marker` | `entities` UPDATE `marker` (1 needs edit, 2 to remove, NULL none) and `updated_at` | No | Not an edit: `edited_at` is untouched. The DB CHECK allows only 1, 2 or NULL. |
| **Set card visibility** `PATCH .../entities/:entityId/visibility` | `entities` UPDATE `visibility`, `updated_at` | No | `edited_at` stays reserved for Constructor saves. `excluded` keeps the card editable but out of every pack. |

### 3.4 Player, activity, media, feedback and seed

| Operation | Tables and columns written | Tx | Trap |
|---|---|---|---|
| **Mark Player opened** `POST /player/opened` | `users` UPDATE `player_opened_at` (only while NULL), `updated_at` | No | Later calls change nothing. The frontend sends it only when the user's `playerOpened` is false. |
| **Record Player time** `POST /activity/player-time` (body `seconds`, 1 to 300) | `user_daily_activity` UPSERT: `player_seconds` +N for the user's local day | No, one upsert | Seconds are added, never set, so two tabs can't overwrite each other. Time gives no drops. |
| **Upload media** `POST /media/upload` | `media_assets` INSERT: `user_id`, `storage_key` (`<uuid><extension>`), `mime_type`, `byte_size`, `original_filename`. The bytes go to the storage driver first: `local` writes under `UPLOAD_DIR`, `vercel-blob` stores a public blob and keeps its URL as the key. | No | Allowed types: jpeg, png, gif, webp. Size limit `MAX_UPLOAD_BYTES` (4 MiB by default). If the INSERT fails after the file is saved, the file stays. Removing an image block in a card edit does not delete its asset. A card delete cleans up only the assets that the card still references at that moment, so removed images stay as orphan rows and files until the account is deleted, which removes all of the user's files. |
| **Send feedback** `POST /feedback` | `feedback` INSERT: `type`, `title` (3 to 80 characters), `message` (5 to 2000), `email`, `language` (from the body, else `uk`), `user_id` of the signed-in user or NULL. `page`, `app_version`, `user_agent` and `screen_size` only for `bug`. | No | A guest must send `email`. For a signed-in user the account's email is used and the body's is ignored. Limit 5 per IP per hour, checked before validation. |
| **Open feedback** `GET /admin/feedback/:id` | `feedback` UPDATE `read_at` = now, only while NULL | No | Opening a message writes. The NULL check is in code, not in the WHERE, so two opens at the same moment can both write. |
| **Mark read or unread** `PATCH /admin/feedback/:id/read` (body `read`) | `feedback` UPDATE `read_at`: now when read and unread before, kept when already read; NULL when `read` is false | No | The first read time survives a second "read". Marking unread clears it, so the next read sets a new one. |
| **Reply to feedback** `POST /admin/feedback/:id/reply` | `feedback` UPDATE as a claim (`WHERE replied_at IS NULL`): `reply_title`, `reply_message`, `replied_at` = now, `replied_by_id`. Then the mail goes to `feedback.email` in `feedback.language`. If the mail fails, the same four columns are cleared again. | No, two statements | One reply per message: a second answer gets 409. If the clearing write also fails, the message stays marked as replied with no mail sent. |
| **Seed base** `npm run db:seed:base` | `permissions` and `roles`: UPSERT by `code` (name and description refreshed). `role_permissions`: UPSERT. | No | The seed only adds mappings. Removing a permission from a role in the seed does not delete the row in a database that already has it. |
| **Seed dev** `npm run db:seed:dev` | `users` INSERT (`email_verified_at` set) and `user_roles` INSERT for the dev admin, only when it is missing | No | Refuses to run when `NODE_ENV` is `production`. The dev login is in [CLAUDE.md](../../CLAUDE.md). |
| **Create admin** `npm run db:create-admin` | `users` INSERT: lower-cased `email`, bcrypt `password_hash`, `display_name` `Admin`, `email_verified_at` = now. `user_roles` INSERT: role `admin`. | No, one nested create | Prompts for the email and the password (typed twice, hidden), and asks for `yes` before writing. Refuses an email that already has an account, and `admin@remindme.local`. Needs the `admin` role from `db:seed:base`. |

## 4. Locks and claims

The races the code guards against, and what wins. The order of the writes is part of each rule. Races it does not guard are noted where they occur, in sections 1 and 3.2 and in [auth.md section 9](../../docs/auth.md#9-known-gaps).

- **First card (`createFirstEntity`).** `SELECT ... FOR UPDATE` on the requester's `users` row comes first in the transaction. Then the earliest-topic lookup, then the category and topic inserts if needed, then the card. A parallel first save waits at the lock and then finds the topic the first save created. This is the only explicit row lock in the code.
- **Card answers (`reviseEntity`, `skipEntity`).** The conditional update of `last_revised_on` is the claim. It is the first write, and its row lock serializes parallel presses. Section 5 lists the steps after it.
- **Single-use tokens (reset, verification, confirmed email change).** Each one claims its own token first (`used_at IS NULL`), and only the winner goes on: it spends the user's other unused tokens, then writes the user row. A lost claim writes nothing more. Reset answers 400, verification answers "already verified" (200), email change answers 400.
- **Feedback reply.** The claim (`replied_at IS NULL`) happens before the mail, so two admins can't both send one. If the mail fails, the claim is released (section 3.4).
- **Password change and `token_version`.** The update runs only `WHERE token_version` equals the value read. A parallel change that moved the version wins, this request writes nothing, and it answers 401.
- **Email change requests.** Spending the older links and inserting the new one happen in one transaction. Two requests at the same moment can still both leave a live link, since neither sees the other's insert. The link that is opened first spends the other.
- **First visits and first reads.** `player_opened_at` and `first_entity_created_at` are written only `WHERE ... IS NULL`, so the first value is kept. `feedback.read_at` is checked in code (section 3.4).
- **Rate limits.** Each hit is one atomic `INSERT ... ON CONFLICT` statement, so parallel requests each count.
- **Delete orders.** Account delete runs topics, then categories, then the user, in one batch. Card delete removes the card first and cleans up its assets afterwards, outside any transaction.

## 5. Card answers: Done and Skip

Done and Skip share one rule, the claim. The transaction of each answer starts with an update that sets `last_revised_on` to the local day only where it is NULL or an earlier day. Only the card's first answer of the day matches the row. A second press that arrives in parallel waits for the first commit, then matches nothing. Because the claim only moves forward, an earlier timezone can't reopen a day.

Order inside the transaction:
1. **Done:** claim; if it won, read `recalled_since`, write `recalled_since`, `memory_state` and `next_on`, and upsert the day's `recalled_count` +1; then `revised_count` +1 and the day's `revised_count` +1.
2. **Skip:** claim (its result is not checked); read `last_revised_on` as stored after the claim; write `skipped_count` +1, `recalled_since` NULL, `memory_state`, `next_on`; then upsert the day's `skipped_count` +1.

The order matters: Skip reads the day after the claim, so `next_on` comes from the stored day and not from the request's own day. A "Not yet" sent from an earlier timezone therefore can't pull the due date back.

**Series.** `recalled_since` is the first day of the current run of "I remember" answers. It is NULL when there is no run. A Done without a run starts one today. Only Skip clears it: a break doesn't. A Done after 20 idle days still continues the run, so that answer makes the card `memorized`. The run length is the number of whole days from `recalled_since` to today (`lib/memory-state.ts`):

| Run length | `memory_state` | `next_on` |
|---|---|---|
| 0 to 2 days | `learning` | run start + 3 days |
| 3 to 6 days | `learning` | run start + 7 days |
| 7 days or more | `memorized` | today + 30 days |

**Done (revise).**
- Claim won (the card's first answer of the day): `recalled_since` = today if it was NULL, then `memory_state` and `next_on` from the table above, and `user_daily_activity.recalled_count` +1. That is one drop.
- Claim lost (a second Done, or a Done after a Skip that day): no run change and no drop. `revised_count` and the day's `revised_count` still go up.
- Either way: `entities.revised_count` +1 and the day's `revised_count` +1, for every press.

**Skip (Not yet).**
- Sets `skipped_count` +1, `recalled_since` NULL, `memory_state` learning, and `next_on` = `last_revised_on` (read after the claim) + 1 day. The day's `skipped_count` +1.
- Gives no drop. `recalled_count` is never lowered, so a drop already given that day stays.
- After a Done that day, it ends the run and overwrites the Done's `next_on` with tomorrow. The card is due tomorrow, though it was answered today.

**Memory states.** What each state means, and how the dots show it, is in [PLAYER.md section 8](../../frontend/docs/PLAYER.md#8-card-states). `memory_state` follows the run in the table above, and no answer writes `new` again.

**Drops.** The rules, and the migration for existing trees, are in [score-progression.md section 2](../../docs/score-progression.md#2-rules). Each day's count is in `user_daily_activity.recalled_count`.

**Pack.** `POST /player/batch` reads the rows, and `lib/player-order.ts` picks them. The pack order is in [PLAYER.md section 8](../../frontend/docs/PLAYER.md#8-card-states). The batch and the round reset are in [section 5](../../frontend/docs/PLAYER.md#5-backend-batch) and [section 6](../../frontend/docs/PLAYER.md#6-round-reset). Only `visibility = included` cards are eligible. `answeredToday` is true when `last_revised_on` is today or later.

## 6. Saving blocks (replaceBlocks)

`replaceBlocks` in `entities.service.ts` runs inside the card's transaction for Create card, Create first card, and Update card when `blocks` is sent:

1. DELETE the `list_block_rows` of the card's blocks.
2. DELETE all `entity_blocks` of the card.
3. INSERT each block at its position: `content_json` for text, code, list and link, `media_asset_id` for image.
4. INSERT the rows of each list block, with positions 0, 1, 2 in array order.

It is a full replace, not a diff. Every save gives the blocks new ids. An image that is removed here keeps its `media_assets` row (see Upload media).

## 7. Content JSON shapes

- **Text:** a TipTap document (`editor.getJSON()`), stored as sent. The API accepts any object; the TipTap schema is the frontend's.
- **Code:** `{ "language": "javascript" | "typescript", "value": "...", "blurredByDefault": false }`. Only these two languages are accepted. A stored language that isn't one of them reads back as `javascript`, and a missing `blurredByDefault` reads back as `false`.
- **List:** `{ "blurRightSideByDefault": true }`. The term pairs are `list_block_rows` (`left_value`, `right_value`), not JSON.
- **Link:** `{ "title": "...", "url": "https://..." }`. The title is trimmed, at most 75 characters, and may be empty. The URL is trimmed, must start with `http://` or `https://`, and is at most 2000 characters. It opens in a new tab.
- **Image:** no `content_json`; `media_asset_id` only.
- **Limits:** at most 20 blocks per card (`MAX_ENTITY_BLOCKS`), positions 0 to 19, unique per card. The API checks all three, and the database enforces the unique `(entity_id, position)` index. The Postgres enum holds the block types, and the `marker` CHECK is the only other check in the database. Which columns each block type fills is checked by the API only.

## 8. Business rules and ownership

**Rules.**
- A category can be empty, and so can a topic. A card belongs to exactly one topic and has a title. The title is not a block and does not count toward the 20.
- A category or a topic is deleted only when it is empty (409). For categories the RESTRICT foreign key backs this up.
- Only `visibility = included` cards enter a Player pack. `excluded` keeps a card editable.
- Account, session and feedback rules are in [auth.md](../../docs/auth.md) and section 3.4.

**Column facts the schema doesn't show.**
- `users.first_entity_created_at` and `users.player_opened_at` are set once, while NULL, and never cleared, even after the library is emptied. They drive the onboarding tips ([PRODUCT.md section 3.6](../../frontend/docs/PRODUCT.md#36-first-run-tips)).
- `users.email_verified_at` is set by verify and reset only while NULL. A confirmed email change sets it to now every time.
- `entities.edited_at` is NULL until the first Constructor save, and only Update card sets it.
- `entities.last_revised_on` moves forward only. `entities.recalled_since` is cleared only by Skip. `entities.next_on` is NULL until the first answer, and no API response carries it: only the pack order reads it.
- `entities.memory_state` never goes back to `new` once the card is answered.
- `user_daily_activity.recalled_count` is never lowered. `player_seconds` is added to, never set.
- `feedback.read_at` keeps its first value until the message is marked unread, which clears it. `feedback.replied_at` is set by the claim, and cleared again when the reply mail fails.

**Ownership.**
- `lib/ownership.ts` checks an id-based request: 404 when the row is missing, 403 when it belongs to someone else and the caller lacks `content:manage_any`. Topics and cards are checked through their parent chain.
- The category list (`GET /categories`) is owner-only, even for an admin. Topic and card lists check the parent by id, so an admin with `content:manage_any` can list another user's topics and cards.
- The Player's `all` scope and the library stats always count the user's own rows, for admins too.
- A user's rows are reached through `categories.user_id`, then `topics.category_id`, then `entities.topic_id`, then `entity_blocks.entity_id`.

## 9. Cascades and delete side effects

| Delete | Effect | Rule |
|---|---|---|
| `users` | `user_roles`, `password_reset_tokens`, `email_verification_tokens`, `email_change_tokens`, `categories`, `media_assets` and `user_daily_activity` are removed. `feedback.user_id` and `feedback.replied_by_id` become NULL. | CASCADE; SET NULL for feedback |
| `categories` | Refused while any topic exists | RESTRICT on `topics.category_id` |
| `topics` | `entities`, then `entity_blocks`, then `list_block_rows` are removed | CASCADE; reached by account delete, and by a card created during a topic delete (section 3.2) |
| `entities` | `entity_blocks`, then `list_block_rows` are removed. Image assets are cleaned by app code, not by a foreign key. | CASCADE; app code |
| `media_assets` | `entity_blocks.media_asset_id` becomes NULL, and the block stays | SET NULL |

A card, topic or category delete leaves `user_daily_activity` and `users.first_entity_created_at` alone: the history belongs to the user. Deleting the account does remove its history, and with it the user's score.

## 10. Seed roles and permissions

- **Roles:** `user` (the default at registration) and `admin`.
- **Permissions:** `content:manage_own` (own categories, topics, cards, blocks and media), `content:manage_any` (any user's content), and `users:manage` (the user list, activation, roles, the feedback inbox and the admin overview).
- **Default map:** `user` gets `content:manage_own`. `admin` gets all three.
- **Guards:** the routes use `requirePermission(...)`, and `auth` reads the roles and permissions from the JWT.
- **Seed:** `prisma/seed-base.ts` (roles, permissions, the map) and `prisma/seed-dev.ts` (the dev admin).

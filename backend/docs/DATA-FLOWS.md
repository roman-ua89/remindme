# Backend Database Data Flows

Operation-centric reference for how PostgreSQL data changes when the RemindMe backend runs. Use this document to trace data per API action and to write ad-hoc SQL queries.

**Related docs:**

- [frontend/docs/DATABASE.md](../../frontend/docs/DATABASE.md) — full schema catalog (tables, fields, indexes, business rules)
- [ARCHITECTURE.md](./ARCHITECTURE.md) — backend structure and request flow
- [prisma/schema.prisma](../prisma/schema.prisma) — source of truth for schema
- Write operations live in [`src/modules/*/*.service.ts`](../src/modules/)

---

## 1. Conventions

| Symbol | Meaning |
|--------|---------|
| **INSERT** | New row created |
| **UPDATE** | Existing row modified |
| **DELETE** | Row removed |
| **READ** | Query only — no database write |
| **CASCADE** | Child rows deleted automatically via foreign-key `ON DELETE` |

**Column names** use SQL `snake_case` to match PostgreSQL (`password_hash`, `user_id`).

**Auto-managed columns** (set by DB or Prisma, not explicitly passed in service code):

| Column | How it is set |
|--------|---------------|
| `id` | UUID generated on INSERT |
| `created_at` | DB default `CURRENT_TIMESTAMP` on INSERT |
| `updated_at` | Prisma `@updatedAt` on UPDATE (tables: `users`, `categories`, `topics`, `entities`, `entity_blocks`) |
| `entities.edited_at` | `NULL` on INSERT; set to `now()` only by Update card (Constructor edit) — not by revise/skip/marker/visibility |
| `is_active` | Default `true` on `users` INSERT |
| `revised_count`, `skipped_count` | Default `0` on `entities` INSERT |
| `memory_state` | Default `new` on `entities` INSERT (column default in the migration); only the answers change it |
| `next_on` | `NULL` on `entities` INSERT; set only by the answers (revise after its claim, skip) |
| `schedule_count` | On `entities` INSERT: `MIN(schedule_count)` of included cards in the topic, else in the category, else `0` (createEntity and createFirstEntity) |
| `visibility` | Default `'included'` on `entities` INSERT |
| `recall_mode` | Default `true` on `entities` INSERT (column default in the migration); createEntity and createFirstEntity take the body's `recallMode`, which the contract defaults to `true` |

All database writes go through **Prisma ORM**. The raw SQL (`$queryRaw` / `$executeRaw`) is the rate-limit counter store in `lib/rate-limit.ts`, which needs an atomic increment-or-reset, and one row lock in `createFirstEntity` (§3.4).

---

## 2. Quick reference

| Domain | Write operations | Read-only operations |
|--------|------------------|----------------------|
| Auth | register, forgotPassword, resetPassword, verifyEmail, resendVerification, logoutEverywhere, updateProfile, updateSettings, requestEmailChange, resendEmailChange, cancelEmailChange, confirmEmailChange, changePassword, deleteAccount (+ rate-limit counters on login, register, forgot-password, resend, email change, change password, delete account) | login, getCurrentUser, logout |
| Users (admin) | updateUser | listUsers, getUser |
| Categories | createCategory, updateCategory, deleteCategory | listCategories, getCategory |
| Topics | createTopic, updateTopic, deleteTopic, setTopicVisibility | listTopics, getTopic |
| Cards | createEntity, createFirstEntity (also a category and a topic when the user has no topic), updateEntity, deleteEntity, reviseEntity, skipEntity, setEntityMarker, setEntityVisibility | listEntities, getEntity, getFirstEntityTarget |
| Player | markPlayerOpened | getPlayerBatch |
| Activity | recordPlayerTime (+ written by reviseEntity / skipEntity) | getDailyActivity, getTodayActivity, getScore |
| Media | uploadMedia | getMediaFile |
| Feedback | createFeedback, setFeedbackRead, replyToFeedback, getFeedback (marks read when unread) | listFeedback |
| Seed | permissions, roles, role_permissions, admin user | — |

**Not implemented:** delete user by an admin (users delete their own account: deleteAccount), create user (admin), reorder (`position` update), delete media asset (no standalone endpoint; assets are deleted only with their card), RBAC admin CRUD.

---

## 3. Operations catalog

### 3.1 Auth & user account

#### Register user

- **Service:** `register()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/register`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | INSERT | `email`, `password_hash`, `display_name`, `language` (the body's `language`, else `uk`) |
| `user_roles` | INSERT | `user_id`, `role_id` (default `user` role) |
| `email_verification_tokens` | INSERT | `user_id`, `token_hash`, `expires_at` (now + 24 hours) |

**Defaults:** `users.id`, `users.is_active = true`, `users.email_verified_at = NULL`, `users.language = 'uk'` when the body has no `language`, `users.created_at`, `users.updated_at`, `email_verification_tokens.id`, `email_verification_tokens.used_at = NULL`, `email_verification_tokens.created_at`

**Note:** The user row, its roles and its first verification token are written by one nested Prisma create, so they succeed or fail together. Two sign-ups with one email at the same moment both pass the email lookup; the unique index on `users.email` stops the slower INSERT (Prisma `P2002`), which `register` answers with the same `409` as a taken email. The verification link (`APP_URL/auth/verify-email?token=<raw>`) is emailed after the response (`runInBackground` in `lib/background.ts`) through `lib/mailer.ts`, in the language saved on the user (`users.language`, see `emails/`), with no DB write except the token cleanup below. A send failure is only logged; registration still succeeds. No session is started and no cookie is set: the user opens the link, then signs in with their password (see Verify email, Login).

**Token cleanup:** every place that creates an email token (register, forgot-password, resend, and request or resend email change) has a 1-in-100 chance to delete every expired token of all three kinds, used or not, in the same background task. A failure there is only logged. `email_change_tokens` are part of this cleanup too (see Request email change).

```sql
DELETE FROM email_verification_tokens WHERE expires_at < now();
DELETE FROM password_reset_tokens WHERE expires_at < now();
DELETE FROM email_change_tokens WHERE expires_at < now();
```

```sql
-- Illustrative
INSERT INTO users (id, email, password_hash, display_name, language, is_active, created_at, updated_at)
VALUES (gen_random_uuid(), 'user@example.com', '$2b$...', 'Display Name', 'uk', true, now(), now());

INSERT INTO user_roles (user_id, role_id)
VALUES ('<user_id>', '<user_role_id>');

INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at, created_at)
VALUES (gen_random_uuid(), '<user_id>', '<sha256_hash>', now() + interval '24 hours', now());
```

---

#### Login

- **Service:** `login()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/login`
- **Transaction:** no
- **DB impact:** READ only for the account. The route's rate limiters write `rate_limit_buckets` first (see Rate-limit counters)

**Tables read:** `users`, `user_roles`, `roles`, `role_permissions`, `permissions`, `email_change_tokens` (for `pendingEmail` in the returned profile)

The JWT carries `ver` = `users.token_version` at login. Every authenticated request (`middleware/auth.ts`) also READs `users.token_version` and `users.is_active` and rejects the session when the account is inactive or `ver` no longer matches.

**Note:** `email_verified_at` is read here: an account whose email is not verified gets the same `auth.invalid_credentials` (401) as a wrong password, so every signed-in user is verified.

---

#### Get current user

- **Service:** `getCurrentUser()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `GET /api/v1/auth/me`
- **DB impact:** READ only (same joins as login profile, plus `email_change_tokens` for `pendingEmail`). The profile also carries `createdAt` and `settings.language` (from `users.language`).

---

#### Logout

- **Route:** `POST /api/v1/auth/logout`
- **DB impact:** none (clears auth cookie only)

---

#### Log out everywhere

- **Service:** `logoutEverywhere()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/logout-all` (signed in)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | UPDATE | `token_version` + 1 |

Every JWT issued before carries the old `ver`, so `auth` rejects it with `401` on every device. The route also clears this browser's cookie.

---

#### Forgot password

- **Service:** `forgotPassword()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/forgot-password`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `password_reset_tokens` | INSERT | `user_id`, `token_hash`, `expires_at` |

**Defaults:** `id`, `created_at`. `used_at` stays NULL until reset.

**Note:** The route answers before the lookup; the lookup, the INSERT and the email run after the response (`runInBackground` in `lib/background.ts`, kept alive on Vercel by `waitUntil`). If the email is not found, or its account is inactive, no row is inserted (silent no-op). The INSERT may come with the token cleanup (see Register user). The response is the same either way, takes the same time and never contains the token. For a known email, the link `APP_URL/auth/reset-password?token=<raw>` is emailed through `lib/mailer.ts` (no DB write for the email). If sending fails, the error is logged and the response is still the same.

```sql
INSERT INTO password_reset_tokens (id, user_id, token_hash, expires_at, created_at)
VALUES (gen_random_uuid(), '<user_id>', '<sha256_hash>', now() + interval '1 hour', now());
```

---

#### Reset password

- **Service:** `resetPassword()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/reset-password`
- **Transaction:** yes

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `password_reset_tokens` | UPDATE | `used_at` (this token first, as a claim; then every other unused token of the user) |
| `users` | UPDATE | `password_hash`, `token_version` (+1); `email_verified_at` (only while it is NULL) |

**Tables read:** `password_reset_tokens` (with `users.is_active`).

**Effect:** the new `token_version` makes every JWT issued before the reset fail the `ver` check in `middleware/auth.ts`, so existing sessions stop working. The reset link proves the user reads the inbox, so an unverified email becomes verified. An unknown, used or expired token, or one of an inactive account, gets `auth.invalid_reset_token` (400) and nothing is written. The claim `UPDATE … WHERE used_at IS NULL` lets only one of two racing requests with the same link through; the other gets the same 400, so one link saves one password.

```sql
BEGIN;
UPDATE password_reset_tokens SET used_at = now() WHERE id = '<token_row_id>' AND used_at IS NULL; -- 0 rows → 400
UPDATE password_reset_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
UPDATE users SET password_hash = '$2b$...', token_version = token_version + 1, updated_at = now() WHERE id = '<user_id>' AND token_version = <read_version>;  -- 0 rows → ROLLBACK, 401
UPDATE users SET email_verified_at = now(), updated_at = now() WHERE id = '<user_id>' AND email_verified_at IS NULL;
COMMIT;
```

---

#### Verify email

- **Service:** `verifyEmail()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/verify-email` (public; body `{ token }`); on success returns `{ message, messageKey }` and sets no cookie: the user signs in with their password next
- **Transaction:** yes (interactive)

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `email_verification_tokens` | UPDATE | `used_at` (this token first, as a claim; then every other unused token of the user) |
| `users` | UPDATE | `email_verified_at` (only while it is NULL, so the first time is kept) |

**Tables read:** `email_verification_tokens` (with `users.is_active`, `users.email_verified_at`).

**Note:** The token is looked up by its SHA-256 hash. An unknown token, or one of an inactive account, gets `auth.invalid_verification_token` (400). Any token of an account that is already verified, used or expired or not, gets `200` `auth.email_already_verified` and nothing is written. Otherwise a used or expired token (older than 24 hours) gets the 400. The link verifies once: the claim `UPDATE … WHERE used_at IS NULL` lets only one of two racing requests through, the other answers `auth.email_already_verified`, and the user's other links are spent with it. Expired tokens disappear with the token cleanup (see Register user).

```sql
BEGIN;
UPDATE email_verification_tokens SET used_at = now() WHERE id = '<token_row_id>' AND used_at IS NULL; -- 0 rows → "already verified"
UPDATE email_verification_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
UPDATE users SET email_verified_at = now(), updated_at = now() WHERE id = '<user_id>' AND email_verified_at IS NULL;
COMMIT;
```

---

#### Resend verification

- **Service:** `resendVerification()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `POST /api/v1/auth/resend-verification` (public; body `{ email }`)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | READ | `id`, `email`, `is_active`, `email_verified_at` |
| `email_verification_tokens` | INSERT | `user_id`, `token_hash`, `expires_at` (now + 24 hours) |

**Note:** Like forgot-password, the response (`auth.verification_email_sent`) comes before the lookup, the same for every email; the lookup, insert and email run after it (`lib/background.ts`). Only an active account with `email_verified_at IS NULL` gets a new token and email. A mail failure is only logged. The INSERT may come with the token cleanup (see Register user).

```sql
SELECT id, email, is_active, email_verified_at FROM users WHERE email = '<lowercased_email>';

INSERT INTO email_verification_tokens (id, user_id, token_hash, expires_at, created_at)
VALUES (gen_random_uuid(), '<user_id>', '<sha256_hash>', now() + interval '24 hours', now());
```

---

#### Update profile

- **Service:** `updateProfile()` — [account.service.ts](../src/modules/auth/account.service.ts)
- **Route:** `PATCH /api/v1/auth/me` (signed in; body `{ displayName }`)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | UPDATE | `display_name` (`NULL` when the trimmed name is empty), `updated_at` |

**Tables read:** `users`, `user_roles`, `roles`, `role_permissions`, `permissions`, `email_change_tokens`. The response is the profile `GET /auth/me` would return, read again after the update.

**Note:** The contract trims the name, caps it at 100 characters and turns an empty one into `null`. Nothing else changes: `email`, `email_verified_at` and `token_version` stay as they are, so sessions remain valid.

```sql
UPDATE users SET display_name = 'New Name', updated_at = now() WHERE id = '<user_id>';
```

---

#### Update settings

- **Service:** `updateSettings()` — [auth.service.ts](../src/modules/auth/auth.service.ts)
- **Route:** `PATCH /api/v1/auth/me/settings` (signed in; body: any subset of `{ language }`, at least one key, `language` is `uk` or `en`)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | UPDATE | `language` (only when the body sends it), `updated_at` |

**Tables read:** `users`, `user_roles`, `roles`, `role_permissions`, `permissions`, `email_change_tokens`. The response is the profile `GET /auth/me` would return, read again after the update, so `settings.language` is the new value.

**Note:** An empty body, or a language other than `uk` or `en`, answers `422` and writes nothing. Nothing else changes: `token_version`, `email` and `password_hash` stay as they are, so no session ends. A guest has no row; the guest's choice is kept only in the browser.

```sql
UPDATE users SET language = 'en', updated_at = now() WHERE id = '<user_id>';
```

---

#### Request email change

- **Service:** `requestEmailChange()` — [account.service.ts](../src/modules/auth/account.service.ts)
- **Route:** `POST /api/v1/auth/me/email-change` (signed in; body `{ newEmail, currentPassword }`)
- **Transaction:** yes (interactive)

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | READ | roles and permissions for the re-issued cookie (the route, before the change); `email`, `password_hash`, `is_active`, `token_version` (the signed-in account) |
| `users` | READ | `id` where `email` is the lowercased `newEmail` (is the address taken?) |
| `email_change_tokens` | UPDATE | `used_at` on every unused token of the user |
| `email_change_tokens` | INSERT | `user_id`, `token_hash`, `new_email` (lowercased), `expires_at` (now + 24 hours) |

**Defaults:** `email_change_tokens.id`, `used_at = NULL`, `created_at`.

**Note:** The checks run in this order, and nothing is written until they all pass. The password is compared with bcrypt first; a wrong one answers `422` with a field error on `currentPassword`. The password comes first so nobody can learn whether an address is registered without it. Then `newEmail` equal to the current email answers `409` `auth.email_unchanged`, and an address already in `users` answers `409` `auth.email_already_registered`. The transaction spends the older unused links and creates one new link, so only the newest link works. The mail with `APP_URL/auth/confirm-email-change?token=<raw>` goes to `new_email` after the response (`runInBackground`); only the token's SHA-256 is stored. `users.email` stays unchanged until that link is opened. The per-account limit (5 per hour, shared with the resend) runs before the service and counts every attempt, a wrong password included (see Rate-limit counters).

```sql
BEGIN;
UPDATE email_change_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
INSERT INTO email_change_tokens (id, user_id, token_hash, new_email, expires_at, created_at)
VALUES (gen_random_uuid(), '<user_id>', '<sha256_hash>', 'new@example.com', now() + interval '24 hours', now());
COMMIT;
```

---

#### Resend email change

- **Service:** `resendEmailChange()` — [account.service.ts](../src/modules/auth/account.service.ts)
- **Route:** `POST /api/v1/auth/me/email-change/resend` (signed in; no body; shares the per-account limit with the request)
- **Transaction:** yes (interactive) for the link swap; the pending lookup is a separate read

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `email_change_tokens` | READ | `new_email` of the pending row: the newest with `used_at IS NULL` and `expires_at` in the future |
| `email_change_tokens` | UPDATE | `used_at` on every unused token of the user, so the old link stops working |
| `email_change_tokens` | INSERT | `user_id`, `token_hash`, `new_email` (the same address), `expires_at` (now + 24 hours) |

**Note:** With no pending request, the route answers `404` "No email change is waiting for confirmation" and writes nothing. Otherwise a new link goes to the same address after the response. The writes are the same as in Request email change.

```sql
SELECT new_email FROM email_change_tokens
WHERE user_id = '<user_id>' AND used_at IS NULL AND expires_at > now()
ORDER BY created_at DESC LIMIT 1;

BEGIN;
UPDATE email_change_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
INSERT INTO email_change_tokens (id, user_id, token_hash, new_email, expires_at, created_at)
VALUES (gen_random_uuid(), '<user_id>', '<sha256_hash>', 'new@example.com', now() + interval '24 hours', now());
COMMIT;
```

---

#### Cancel email change

- **Service:** `cancelEmailChange()` — [account.service.ts](../src/modules/auth/account.service.ts)
- **Route:** `DELETE /api/v1/auth/me/email-change` (signed in)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `email_change_tokens` | UPDATE | `used_at` on every unused token of the user |

**Note:** Nothing else changes; `users.email` stays as it is. The answer is `200` even when nothing is pending (zero rows updated). Afterwards `GET /auth/me` returns `pendingEmail: null`. This route has no extra rate limit.

```sql
UPDATE email_change_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
```

---

#### Confirm email change

- **Service:** `confirmEmailChange()` — [account.service.ts](../src/modules/auth/account.service.ts); the cookie re-issue is in the route, [auth.routes.ts](../src/modules/auth/auth.routes.ts)
- **Route:** `POST /api/v1/auth/confirm-email-change` (public, `optionalAuth`; body `{ token }`)
- **Transaction:** yes (interactive)

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `email_change_tokens` | READ | by `token_hash`, with `users.email` and `users.is_active` |
| `email_change_tokens` | UPDATE | `used_at`: this token first, as a claim with `WHERE used_at IS NULL`; then every other unused token of the user |
| `users` | UPDATE | `email` (= `new_email`), `email_verified_at` (= now, even if it was set before), `token_version` + 1, `updated_at` |

**Note:** An unknown, used or expired link, or one of a deactivated account, answers `400` `auth.invalid_email_change_token` and writes nothing. The claim `UPDATE … WHERE used_at IS NULL` lets only one of two racing requests with the same link through: the other finds no row, the transaction writes nothing more and it gets the same `400`. If another account took the address after the request was made, the unique index on `users.email` fails the last UPDATE (Prisma `P2002`). The whole transaction rolls back, so the link stays unused, and the answer is `409` `auth.email_already_registered`.

**Effect:** the new `token_version` makes every JWT issued before fail the `ver` check, so the other sessions end. The browser that sent the request keeps its session only when it is signed in as this user: the route then reads the user's roles and permissions again (`getCurrentUser`) and issues a new cookie with the new `ver`, with the same options as login. Every other session of this user ends. Sessions of other users are not affected. After the response a security notice goes to the **old** address (`runInBackground`; a failed send is only logged).

```sql
SELECT id, user_id, new_email, expires_at, used_at FROM email_change_tokens WHERE token_hash = '<sha256_hash>';

BEGIN;
UPDATE email_change_tokens SET used_at = now() WHERE id = '<token_row_id>' AND used_at IS NULL; -- 0 rows → 400
UPDATE email_change_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
UPDATE users SET email = 'new@example.com', email_verified_at = now(), token_version = token_version + 1, updated_at = now()
WHERE id = '<user_id>';
COMMIT;
```

---

#### Change password

- **Service:** `changePassword()` — [account.service.ts](../src/modules/auth/account.service.ts); the cookie re-issue is in the route, [auth.routes.ts](../src/modules/auth/auth.routes.ts)
- **Route:** `POST /api/v1/auth/me/password` (signed in; body `{ currentPassword, newPassword }`; per-account limit of 5 failed attempts per 15 minutes)
- **Transaction:** yes (interactive)

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | READ | `email`, `password_hash`, `is_active` (the signed-in account) |
| `users` | UPDATE | `password_hash` (bcrypt, cost 12), `token_version` + 1, `updated_at`, only while `token_version` is still the value read |
| `password_reset_tokens` | UPDATE | `used_at` on every unused token of the user |

**Note:** The checks run in this order, and nothing is written until they all pass. The current password is compared with bcrypt; a wrong one answers `422` with a field error on `currentPassword`. A new password equal to the current one answers `422` with a field error on `newPassword`. Only then is the new password hashed. The transaction saves the hash and bumps `token_version` only if `token_version` is still the value read; if a parallel password change, reset, email change or logout-everywhere moved it, that change already ended this session, so nothing is written and the request answers `401`. It then spends the unused reset links, so a link requested before the change can't replace the new password. The notice goes to `users.email` after the response (`runInBackground`); a failed send is only logged.

**Effect:** the new `token_version` makes every JWT issued before fail the `ver` check, so every other session ends with `401` on its next request. The route reads the roles and permissions before the change and re-issues this browser's cookie with the new `ver` (the same options as login), so nothing after the commit reads the database, so the browser that made the change stays signed in. Sessions of other users are not affected. The email does not change.

```sql
BEGIN;
UPDATE users SET password_hash = '$2b$...', token_version = token_version + 1, updated_at = now() WHERE id = '<user_id>';
UPDATE password_reset_tokens SET used_at = now() WHERE user_id = '<user_id>' AND used_at IS NULL;
COMMIT;
```

---

#### Delete account

- **Service:** `deleteAccount()` — [account.service.ts](../src/modules/auth/account.service.ts)
- **Route:** `DELETE /api/v1/auth/me` (signed in; body `{ currentPassword, confirmEmail }`; per-account limit of 5 failed attempts per 15 minutes)
- **Transaction:** yes (batch, so a large library's cascades are not cut off by the interactive-transaction timeout), for the deletes; the `media_assets` read runs just before it

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | READ | `email`, `password_hash`, `is_active`, with `user_roles` → `roles.code` |
| `users` | READ (count) | only for an admin: other active users with the `admin` role |
| `media_assets` | READ | `storage_key` of every asset of the user |
| `topics` | DELETE | every topic in the user's categories; `entities`, `entity_blocks`, `list_block_rows` cascade |
| `categories` | DELETE | every category of the user |
| `users` | DELETE | the user row; `user_roles`, `password_reset_tokens`, `email_verification_tokens`, `email_change_tokens`, `media_assets`, `user_daily_activity` cascade; `feedback.user_id` and `feedback.replied_by_id` set to NULL (the messages stay) |

**Note:** The checks run in this order, and nothing is written until they all pass. A wrong password answers `422` with a field error on `currentPassword`; a `confirmEmail` that does not match `users.email` (case ignored) answers `422` with a field error on `confirmEmail`. An admin is refused with `409` `auth.last_admin` when no other active user has the `admin` role. `topics.category_id` is `ON DELETE RESTRICT`, so the topics are deleted before the categories; a delete of the user row alone would fail on it. After the commit the stored image files are deleted through the storage driver (`runInBackground`; a failed delete is only logged and leaves an orphan file). Rate-limit buckets keyed by this user stay until they expire.

**Effect:** the route clears this browser's cookie. Every other session of the user fails `auth` with `401` on its next request, because the user row is gone.

```sql
SELECT storage_key FROM media_assets WHERE user_id = '<user_id>';

BEGIN;
DELETE FROM topics WHERE category_id IN (SELECT id FROM categories WHERE user_id = '<user_id>');
DELETE FROM categories WHERE user_id = '<user_id>';
DELETE FROM users WHERE id = '<user_id>';
COMMIT;
```

---

#### Rate-limit counters

- **Code:** `PrismaRateLimitStore` in [lib/rate-limit.ts](../src/lib/rate-limit.ts); limits in [auth.rate-limits.ts](../src/modules/auth/auth.rate-limits.ts)
- **Routes:** `POST /api/v1/auth/login`, `/register`, `/forgot-password`, `/resend-verification` and `POST /api/v1/feedback`, before validation; `POST /api/v1/auth/me/email-change` and `/me/email-change/resend`, and `POST /api/v1/auth/me/password`, after `auth` (keyed by user id)
- **Transaction:** no (each statement is atomic)

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `rate_limit_buckets` | INSERT … ON CONFLICT UPDATE | `key`; `hits` +1, or 1 when the window has ended; `reset_at` = now + window when a window starts |
| `rate_limit_buckets` | UPDATE | `hits` −1, on the limiters that count failed attempts only (login, change password, delete account), when the attempt succeeds, so correct passwords don't count |
| `rate_limit_buckets` | DELETE | Expired rows, on about 1 in 100 increments |

**Note:** One row per limiter and client. `key` is `<limiter>:<sha256 of the client key>` (IP, IP + email, email or user id), so no raw email is stored. Each request adds a hit to every limiter on its route (login and forgot-password have two). Once `hits` passes the limit, the route answers 429 and the service never runs. Times use the database clock (`now()`).

```sql
INSERT INTO rate_limit_buckets (key, hits, reset_at)
VALUES ('login-account:<sha256>', 1, now() + interval '15 minutes')
ON CONFLICT (key) DO UPDATE SET
    hits = CASE WHEN rate_limit_buckets.reset_at <= now() THEN 1 ELSE rate_limit_buckets.hits + 1 END,
    reset_at = CASE WHEN rate_limit_buckets.reset_at <= now() THEN EXCLUDED.reset_at ELSE rate_limit_buckets.reset_at END
RETURNING hits, reset_at;
```

---

#### Update user (admin)

- **Service:** `updateUser()` — [users.service.ts](../src/modules/users/users.service.ts)
- **Route:** `PATCH /api/v1/users/:id`
- **Transaction:** yes

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | UPDATE | `is_active`, `display_name` (when provided); `token_version` +1 when the roles change |
| `user_roles` | DELETE | all rows for `user_id` (when `roleCodes` differ from the current roles) |
| `user_roles` | INSERT | `user_id`, `role_id` per role (replaces previous assignments) |

**Tables read:** `roles` (the codes sent), `user_roles` (the current roles, when `roleCodes` is sent).

**Note:** Roles and permissions are signed into the session JWT, and `middleware/auth.ts` reads only `is_active` and `token_version` from the database. So a role change bumps `token_version`: the user's sessions end, and the next sign-in signs the new roles into the token. The same set of roles sent again changes neither `user_roles` nor `token_version`.

```sql
BEGIN;
SELECT role_id FROM user_roles WHERE user_id = '<user_id>';
DELETE FROM user_roles WHERE user_id = '<user_id>';
INSERT INTO user_roles (user_id, role_id) VALUES ('<user_id>', '<admin_role_id>');
UPDATE users SET is_active = false, display_name = 'New Name', token_version = token_version + 1, updated_at = now()
WHERE id = '<user_id>';
COMMIT;
```

---

### 3.2 Categories

#### Create category

- **Service:** `createCategory()` — [categories.service.ts](../src/modules/categories/categories.service.ts)
- **Route:** `POST /api/v1/categories`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `categories` | INSERT | `user_id`, `name`, `position` |

**Logic:** `position = MAX(position) + 1` for the current user (starts at `0`).

```sql
INSERT INTO categories (id, user_id, name, position, created_at, updated_at)
VALUES (gen_random_uuid(), '<user_id>', 'Work', 0, now(), now());
```

---

#### Update category

- **Service:** `updateCategory()` — [categories.service.ts](../src/modules/categories/categories.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `categories` | UPDATE | `name` (+ `updated_at`) |

---

#### Delete category

- **Service:** `deleteCategory()` — [categories.service.ts](../src/modules/categories/categories.service.ts)
- **Route:** `DELETE /api/v1/categories/:categoryId`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `categories` | DELETE | row by `id` |

**Guard:** Blocked in app code if the category has any topics (`topicCount > 0`). FK `topics.category_id` uses `ON DELETE RESTRICT`.

```sql
DELETE FROM categories WHERE id = '<category_id>';
-- Fails if: SELECT COUNT(*) FROM topics WHERE category_id = '<category_id>' > 0
```

---

### 3.3 Topics

#### Create topic

- **Service:** `createTopic()` — [topics.service.ts](../src/modules/topics/topics.service.ts)
- **Route:** `POST /api/v1/categories/:categoryId/topics`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `topics` | INSERT | `category_id`, `name`, `position` |

**Logic:** `position = MAX(position) + 1` within the category.

```sql
INSERT INTO topics (id, category_id, name, position, created_at, updated_at)
VALUES (gen_random_uuid(), '<category_id>', 'JavaScript', 0, now(), now());
```

---

#### Update topic

- **Service:** `updateTopic()` — [topics.service.ts](../src/modules/topics/topics.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `topics` | UPDATE | `name` (+ `updated_at`) |

---

#### Delete topic

- **Service:** `deleteTopic()` — [topics.service.ts](../src/modules/topics/topics.service.ts)
- **Route:** `DELETE /api/v1/categories/:categoryId/topics/:topicId`
- **Transaction:** no

| Table | Operation | Columns / effect |
|-------|-----------|------------------|
| `topics` | DELETE | row by `id` |
| `entities` | CASCADE DELETE | all rows where `topic_id` matches |
| `entity_blocks` | CASCADE DELETE | blocks of deleted cards |
| `list_block_rows` | CASCADE DELETE | rows of deleted blocks |

```sql
DELETE FROM topics WHERE id = '<topic_id>';
-- Cascades: entities → entity_blocks → list_block_rows
```

---

#### Set topic visibility (Topics list)

- **Service:** `setTopicVisibility()` — [topics.service.ts](../src/modules/topics/topics.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId/visibility` — body `{ "visibility": "included" | "excluded" }`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | UPDATE (all rows where `topic_id` matches) | `visibility`, `updated_at`; `edited_at` untouched |
| `topics` | — | not written (topic visibility is derived from its cards) |

```sql
UPDATE entities SET visibility = $1, updated_at = now() WHERE topic_id = $2;
```

**Note:** an empty topic has no cards to update; the frontend disables its switch when `entityCount = 0`.

---

### 3.4 Cards

#### Create card

- **Service:** `createEntity()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `POST /api/v1/categories/:categoryId/topics/:topicId/entities`
- **Transaction:** yes

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | INSERT | `topic_id`, `title`, `recall_mode`, `position` |
| `users` | UPDATE | `first_entity_created_at`, `updated_at` (the library owner's row, only while `NULL`) |
| *(via `replaceBlocks`)* | see §3.5 | |

**Logic:** `position = MAX(position) + 1` within the topic. `recall_mode` is the body's `recallMode` (default `true`). `memory_state` takes its default `new` and `next_on` stays `NULL`. Then all blocks are inserted via `replaceBlocks`. Last, the library owner's `first_entity_created_at` is set if it is still `NULL`; it is never cleared.

```sql
INSERT INTO entities (id, topic_id, title, position, revised_count, skipped_count, schedule_count, visibility, recall_mode, created_at, updated_at)
VALUES (gen_random_uuid(), '<topic_id>', 'My Entity', 0, 0, 0, <min_schedule_count>, 'included', true, now(), now());
-- followed by replaceBlocks (§3.5)
UPDATE users SET first_entity_created_at = now(), updated_at = now() WHERE id = '<owner_id>' AND first_entity_created_at IS NULL;
```

---

#### Create first card

- **Service:** `createFirstEntity()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `POST /api/v1/entities/first` (body: the card fields plus `categoryName` and `topicName`, 1 to 100 characters after trim); guarded by `auth` and `content:manage_own`. The frontend's first-card page, `/cards/new`, sends it
- **Transaction:** yes

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | SELECT … FOR UPDATE | `id` (row lock on the requester, held until the transaction ends) |
| `categories` | INSERT (only when the user has no topic) | `user_id`, `name`, `position` |
| `topics` | INSERT (only with that new category) | `category_id`, `name`, `position` = 0 |
| `entities` | INSERT | as in Create card, into the earliest topic or the new one |
| `users` | UPDATE | `first_entity_created_at`, `updated_at` (only while `NULL`) |
| *(via `replaceBlocks`)* | see §3.5 | |

**Logic:** the blocks are validated first. Inside the transaction the requester's `users` row is locked, so a second first save waits and then sees the topic that the first one created. The service takes the user's earliest topic across their own categories (`created_at`, then `id`); a category with no topics does not count. If there is one, the card goes into it and the body's `categoryName` and `topicName` are ignored. If not, the service creates the category (`position` = max + 1, no reorder API) and its first topic (`position` = 0), and the card goes into that topic. The card's `position`, its initial `schedule_count` and its blocks are set as in Create card. Last, the requester's `first_entity_created_at` is set if it is still `NULL`. The response is the card with its blocks and `categoryId`, with status `201`.

```sql
SELECT id FROM users WHERE id = '<user_id>'::uuid FOR UPDATE;
-- earliest topic of the user's own categories; no row when the user has no topic
SELECT t.* FROM topics t JOIN categories c ON c.id = t.category_id WHERE c.user_id = '<user_id>' ORDER BY t.created_at, t.id LIMIT 1;
-- only when that returns no row:
INSERT INTO categories (id, user_id, name, position, created_at, updated_at) VALUES (gen_random_uuid(), '<user_id>', '<categoryName>', <max_position + 1>, now(), now());
INSERT INTO topics (id, category_id, name, position, created_at, updated_at) VALUES (gen_random_uuid(), '<category_id>', '<topicName>', 0, now(), now());
-- then the entities INSERT of Create card and replaceBlocks (§3.5)
UPDATE users SET first_entity_created_at = now(), updated_at = now() WHERE id = '<user_id>' AND first_entity_created_at IS NULL;
```

---

#### Read first-card target

- **Service:** `getFirstEntityTarget()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `GET /api/v1/entities/first`; guarded by `auth` and `content:manage_own`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| — | READ | — |

**Logic:** returns `{ target: { categoryId, categoryName, topicId, topicName } }` for the earliest topic of the user's own categories, or `{ target: null }` when the user has no topic. Nothing is written.

---

#### Update card

- **Service:** `updateEntity()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId`
- **Transaction:** yes

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | UPDATE | `title`, `recall_mode`, `visibility` (when provided); `edited_at = now()` always |
| *(via `replaceBlocks`, optional)* | see §3.5 | when `blocks` is in request body |

**Logic:** only the fields sent in the body are set. The Constructor's save sends `title`, `recallMode` and `blocks` together.

```sql
UPDATE entities SET title = '<title>', recall_mode = <true|false>, edited_at = now(), updated_at = now() WHERE id = '<entity_id>';
-- followed by replaceBlocks (§3.5) when blocks is in the body
```

---

#### Delete card

- **Service:** `deleteEntity()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `DELETE /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId`
- **Transaction:** no

| Table | Operation | Columns / effect |
|-------|-----------|------------------|
| `entities` | DELETE | row by `id` |
| `entity_blocks` | CASCADE DELETE | all blocks for card |
| `list_block_rows` | CASCADE DELETE | all rows for those blocks |
| `media_assets` | DELETE | app code, only when no block references it; stored file removed by the storage driver |

**Note:** Image assets are deleted with their card. `deleteEntity()` collects the card's `media_asset_id` values before the delete, then calls `deleteMediaAssetsIfUnreferenced()`: for each asset that no block still references, it removes the stored file through the storage driver and deletes the `media_assets` row. The `entity_blocks.media_asset_id` foreign key (`ON DELETE SET NULL`) only clears references; it does not delete assets.

---

#### Revise card (Player)

- **Service:** `reviseEntity()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/revise`
- **Header:** `X-Timezone` (IANA, e.g. `Europe/Kyiv`; set by the frontend Axios client). Missing/invalid → UTC.
- **Transaction:** yes (`prisma.$transaction`)
- **Behavior:** "I remember" counts as a recalled card only once per card per local day. A Done claims the card for today by setting `last_revised_on`, but only where it is null or an earlier day, so a Done after an earlier Done or Skip that day matches no row and gives no drop. Only a successful claim starts or keeps the series and adds 1 to the day's `recalled_count`: it sets `recalled_since` (today where it was null), `memory_state` and `next_on` from the series length (see the SQL). A second Done that day matches no row and changes none of these. Every press still counts in `revised_count` and `schedule_count`. Time never changes the state; only an answer does.

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | UPDATE (claim) | `last_revised_on` = local day, where it is null or earlier |
| `entities` | READ (after a successful claim, same transaction) | `recalled_since`, the start of the series |
| `entities` | UPDATE (after a successful claim) | `recalled_since` (the series start; today where it was null), `memory_state`, `next_on` |
| `user_daily_activity` | UPSERT (after a successful claim) | `recalled_count` (increment by 1) for (`req.user.id`, user's local date) |
| `entities` | UPDATE | `revised_count`, `schedule_count` (increment by 1) |
| `user_daily_activity` | UPSERT | `revised_count` (increment by 1) for (`req.user.id`, user's local date) — [lib/daily-activity.ts](../src/lib/daily-activity.ts) |

```sql
-- 1. Claim the card for today; updates no row if it was already answered today (Done or Skip)
UPDATE entities SET last_revised_on = '<local_yyyy_mm_dd>', updated_at = now()
WHERE id = '<entity_id>' AND (last_revised_on IS NULL OR last_revised_on < '<local_yyyy_mm_dd>');

-- 2. Only if step 1 updated one row: read the series start after the claim (same transaction)
SELECT recalled_since FROM entities WHERE id = '<entity_id>';
-- series_start = recalled_since, or the local day when it is NULL. Series = whole days from series_start to the local day:
--   0–2 days: memory_state 'learning', next_on = series_start + 3
--   3–6 days: memory_state 'learning', next_on = series_start + 7
--   7 days or more: memory_state 'memorized', next_on = local day + 30   (lib/memory-state.ts)
UPDATE entities
SET recalled_since = '<series_start>', memory_state = '<learning | memorized>', next_on = '<next_on>', updated_at = now()
WHERE id = '<entity_id>';

INSERT INTO user_daily_activity (user_id, activity_date, recalled_count, updated_at)
VALUES ('<user_id>', '<local_yyyy_mm_dd>', 1, now())
ON CONFLICT (user_id, activity_date)
DO UPDATE SET recalled_count = user_daily_activity.recalled_count + 1, updated_at = now();

-- 3. Every press
UPDATE entities SET revised_count = revised_count + 1, schedule_count = schedule_count + 1, updated_at = now()
WHERE id = '<entity_id>';

INSERT INTO user_daily_activity (user_id, activity_date, revised_count, updated_at)
VALUES ('<user_id>', '<local_yyyy_mm_dd>', 1, now())
ON CONFLICT (user_id, activity_date)
DO UPDATE SET revised_count = user_daily_activity.revised_count + 1, updated_at = now();
```

---

#### Skip card (Player)

- **Service:** `skipEntity()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/skip`
- **Header:** `X-Timezone` (same as revise)
- **Transaction:** yes (`prisma.$transaction`)
- **Behavior:** "Not yet" ends the series and counts as the card's answer for today, so a later "I remember" that day gives no drop. It never gives a drop and never lowers `recalled_count`. The card becomes `learning` and is due the day after its `last_revised_on` as it stands after the claim, so an earlier timezone cannot move the date back.

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | UPDATE (claim) | `last_revised_on` = local day, where it is null or earlier (moves forward only) |
| `entities` | READ (after the claim, same transaction) | `last_revised_on` |
| `entities` | UPDATE | `skipped_count` (increment by 1), `recalled_since` = NULL, `memory_state` = `learning`, `next_on` = `last_revised_on` + 1 day |
| `user_daily_activity` | UPSERT | `skipped_count` (increment by 1) for (`req.user.id`, user's local date) |

```sql
-- 1. Claim, as in Revise (moves last_revised_on forward only)
UPDATE entities SET last_revised_on = '<local_yyyy_mm_dd>', updated_at = now()
WHERE id = '<entity_id>' AND (last_revised_on IS NULL OR last_revised_on < '<local_yyyy_mm_dd>');

-- 2. Read last_revised_on after the claim, then end the series; next_on is the day after it
SELECT last_revised_on FROM entities WHERE id = '<entity_id>';
UPDATE entities
SET skipped_count = skipped_count + 1, recalled_since = NULL, memory_state = 'learning',
    next_on = '<last_revised_on + 1 day>', updated_at = now()
WHERE id = '<entity_id>';

INSERT INTO user_daily_activity (user_id, activity_date, skipped_count, updated_at)
VALUES ('<user_id>', '<local_yyyy_mm_dd>', 1, now())
ON CONFLICT (user_id, activity_date)
DO UPDATE SET skipped_count = user_daily_activity.skipped_count + 1, updated_at = now();
```

---

#### Set card marker (Constructor / Player)

- **Service:** `setEntityMarker()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/marker` — body `{ "marker": 1 | 2 | null }`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | UPDATE | `marker` (`1` = needs edit, `2` = to remove, `NULL` = none; DB CHECK constraint) |

```sql
UPDATE entities SET marker = $1, updated_at = now() WHERE id = $2;
```

Read side: category and topic responses carry `markers`, the distinct non-null `entities.marker` values below them in ascending order (`[]` when none; excluded cards count).

```sql
SELECT topic_id, marker FROM entities WHERE topic_id = ANY($1) AND marker IS NOT NULL
GROUP BY topic_id, marker ORDER BY marker;
```

---

#### Set card visibility (Cards list)

- **Service:** `setEntityVisibility()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Route:** `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/visibility` — body `{ "visibility": "included" | "excluded" }`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `entities` | UPDATE | `visibility`, `updated_at`; `edited_at` untouched (reserved for Constructor saves) |

```sql
UPDATE entities SET visibility = $1, updated_at = now() WHERE id = $2;
```

---

#### Get Player batch

- **Service:** `getPlayerBatch()` — [player.service.ts](../src/modules/player/player.service.ts)
- **Route:** `POST /api/v1/player/batch`
- **Header:** `X-Timezone` (sets the local day for `answeredToday`; missing/invalid → UTC)
- **Transaction:** no
- **Behavior:** ownership check on scope (`all` has none: its filter keeps only the user's own cards, through `topics` → `categories.user_id`); eligible rows (`visibility = included`, not in `excludeEntityIds`); pick up to `limit` ids with `pickPack` (`lib/player-order.ts`: the oldest new card when `limit` is more than 1, then forgotten cards, due cards oldest first, more new cards, nearest `next_on`; equal dates at random; shuffled); load full cards with blocks + `categoryId`. Each card gets `answeredToday`: true when its `last_revised_on` is the request's local day or later (later only after a move to an earlier timezone), that is, a Done or Skip already happened today. See [PLAYER.md](../../frontend/docs/PLAYER.md).

| Table | Operation | Notes |
|-------|-----------|-------|
| `entities` (+ `topics`, `categories`, `entity_blocks`, `list_block_rows`, `media_assets`) | READ | Pack pick (`pickPack`), then full card load (`last_revised_on` for `answeredToday`) |

---

#### Mark Player opened

- **Service:** `markPlayerOpened()` — [player.service.ts](../src/modules/player/player.service.ts)
- **Route:** `POST /api/v1/player/opened` (signed in with `content:manage_own`; no body; answers `204`)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `users` | UPDATE | `player_opened_at`, `updated_at` (only while `NULL`, so the first visit is kept) |

**Note:** The frontend sends it when the Player opens with `playerOpened: false`, so a first visit counts even without Player time, Done or Skip. Later calls change nothing.

```sql
UPDATE users SET player_opened_at = now(), updated_at = now() WHERE id = '<user_id>' AND player_opened_at IS NULL;
```

---

### 3.4.1 Activity

#### Get daily activity (Home chart)

- **Service:** `getDailyActivity()` — [activity.service.ts](../src/modules/activity/activity.service.ts)
- **Route:** `GET /api/v1/activity/daily?month=YYYY-MM`
- **Transaction:** no
- **Behavior:** returns only days that have a row (sparse); the frontend zero-fills the month. Never recomputed from `entities` — the table is the source of truth for per-day history (lifetime counters predating it are not backfilled).

| Table | Operation | Notes |
|-------|-----------|-------|
| `user_daily_activity` | READ | PK range scan on (`user_id`, `activity_date`) for one month |
| `user_daily_activity` | READ | Earliest row for the user → `firstActivityDate` (lower bound for month paging; `null` if none) |

```sql
SELECT activity_date, revised_count, skipped_count, player_seconds FROM user_daily_activity
WHERE user_id = '<user_id>' AND activity_date >= '2026-10-01' AND activity_date < '2026-11-01'
ORDER BY activity_date;

SELECT activity_date FROM user_daily_activity
WHERE user_id = '<user_id>' ORDER BY activity_date LIMIT 1;  -- firstActivityDate
```

#### Get today's activity (Player timer start value)

- **Service:** `getTodayActivity()` — [activity.service.ts](../src/modules/activity/activity.service.ts)
- **Route:** `GET /api/v1/activity/today`
- **Transaction:** no
- **Behavior:** reads the row for the user's local day (`X-Timezone`); returns zeros when there is none (nothing is created).

| Table | Operation | Notes |
|-------|-----------|-------|
| `user_daily_activity` | READ | PK lookup (`user_id`, local `activity_date`) |

#### Get score (Home tree and sun)

- **Service:** `getScore()` — [activity.service.ts](../src/modules/activity/activity.service.ts) → `computeScore()` in [lib/score.ts](../src/lib/score.ts)
- **Route:** `GET /api/v1/activity/score`
- **Header:** `X-Timezone` (sets today's local day for `earnedToday`; missing/invalid → UTC)
- **Transaction:** no
- **Behavior:** read-only. `totalDrops` is the sum of `recalled_count` over all the user's days, and `earnedToday` is today's `recalled_count`. `computeScore()` derives the level, tree stage and sun gradation from `totalDrops`. Nothing is subtracted, and Player time adds nothing. Nothing is stored or cached, so there is no total to keep in sync.

| Table | Operation | Notes |
|-------|-----------|-------|
| `user_daily_activity` | READ | `SUM(recalled_count)` over all the user's rows, and the row for the local day |

```sql
SELECT COALESCE(SUM(recalled_count), 0) AS total_drops FROM user_daily_activity
WHERE user_id = '<user_id>';

SELECT recalled_count FROM user_daily_activity
WHERE user_id = '<user_id>' AND activity_date = '<local_yyyy_mm_dd>';
```

#### Record Player time

- **Service:** `recordPlayerTime()` — [activity.service.ts](../src/modules/activity/activity.service.ts) → `recordPlayerSeconds()` in [lib/daily-activity.ts](../src/lib/daily-activity.ts)
- **Route:** `POST /api/v1/activity/player-time` — body `{ seconds: 1..300 }`
- **Transaction:** no (single upsert)
- **Behavior:** the Player reports elapsed seconds every ~30s, on leaving and on `pagehide` (`fetch` keepalive). Values are **added**, never set, so concurrent tabs or overlapping reports can't overwrite each other. Returns today's row.

| Table | Operation | Notes |
|-------|-----------|-------|
| `user_daily_activity` | UPSERT | `player_seconds` (increment by `seconds`) for (`req.user.id`, user's local date) |

```sql
INSERT INTO user_daily_activity (user_id, activity_date, player_seconds, updated_at)
VALUES ('<user_id>', '2026-10-26', 30, now())
ON CONFLICT (user_id, activity_date)
DO UPDATE SET player_seconds = user_daily_activity.player_seconds + 30, updated_at = now();
```

---

### 3.5 Internal: replaceBlocks

Used by `createEntity`, `createFirstEntity` and `updateEntity` when blocks are saved. Not a public API.

- **Function:** `replaceBlocks()` — [entities.service.ts](../src/modules/entities/entities.service.ts)
- **Strategy:** full replace — delete all existing blocks and rows, then re-insert

| Step | Table | Operation | Columns set |
|------|-------|-----------|-------------|
| 1 | `list_block_rows` | DELETE | rows linked to card's blocks |
| 2 | `entity_blocks` | DELETE | all rows where `entity_id` matches |
| 3 | `entity_blocks` | INSERT | `entity_id`, `block_type`, `position`, `content_json` (text/code/list/link), `media_asset_id` (image) |
| 4 | `list_block_rows` | INSERT | `block_id`, `position`, `left_value`, `right_value` (list blocks only) |

**Block type → columns:**

| `block_type` | `content_json` | `media_asset_id` |
|--------------|----------------|------------------|
| `text` | TipTap/ProseMirror JSON | NULL |
| `code` | `{ language, value, blurredByDefault }` | NULL |
| `image` | NULL | FK to `media_assets.id` |
| `list` | `{ blurRightSideByDefault }` | NULL (+ child rows in `list_block_rows`) |
| `link` | `{ title, url }` | NULL |

```sql
DELETE FROM list_block_rows
WHERE block_id IN (SELECT id FROM entity_blocks WHERE entity_id = '<entity_id>');

DELETE FROM entity_blocks WHERE entity_id = '<entity_id>';

INSERT INTO entity_blocks (id, entity_id, block_type, position, content_json, media_asset_id, created_at, updated_at)
VALUES (gen_random_uuid(), '<entity_id>', 'text', 0, '{"type":"doc",...}', NULL, now(), now());

INSERT INTO list_block_rows (id, block_id, position, left_value, right_value)
VALUES (gen_random_uuid(), '<block_id>', 0, 'Term', 'Definition');
```

---

### 3.6 Media

#### Upload media

- **Service:** `uploadMedia()` — [media.service.ts](../src/modules/media/media.service.ts)
- **Route:** `POST /api/v1/media/upload`
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `media_assets` | INSERT | `user_id`, `storage_key`, `mime_type`, `byte_size`, `original_filename` |

**Side effect (not DB):** bytes saved through the storage driver (`lib/storage.ts`): `local` writes `UPLOAD_DIR/<storage_key>`; `vercel-blob` uploads a public blob and stores its URL as `storage_key`.

```sql
INSERT INTO media_assets (id, user_id, storage_key, mime_type, byte_size, original_filename, created_at)
VALUES (gen_random_uuid(), '<user_id>', '<uuid>.png', 'image/png', 12345, 'photo.png', now());
```

**Delete:** only on card deletion, via `deleteMediaAssetsIfUnreferenced()`: when no block still references an asset, it deletes the stored file through the storage driver, then the row. A failed storage delete is ignored, so a file can remain with no row. Block replacement does not delete assets, so orphan `media_assets` rows can remain there.

---

### 3.6.1 Feedback

#### Send feedback

- **Service:** `createFeedback()` — [feedback.service.ts](../src/modules/feedback/feedback.service.ts)
- **Route:** `POST /api/v1/feedback` (guest or signed in; 5 per hour per IP, checked before the body is read)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `feedback` | INSERT | `type`, `title`, `message`, `email`, `language` (the body's `language`, else `uk`), `user_id` (the signed-in user, else NULL); `page`, `app_version`, `user_agent`, `screen_size` for type `bug` only, else NULL |
| `users` | READ | `email` of the signed-in user |

**Defaults:** `feedback.id`, `feedback.read_at`, `feedback.reply_title`, `feedback.reply_message`, `feedback.replied_at`, `feedback.replied_by_id` = NULL, `feedback.created_at` = now.

**Note:** `title` must be 3–80 characters and `message` 5–2000, both after trimming (422 on the field otherwise). A guest must give `email` (422 on the field otherwise), stored in lower case. A signed-in user's account email is used and an `email` in the body is ignored. The rate-limit counter in `rate_limit_buckets` is written first (see Rate-limit counters).

```sql
-- Illustrative
INSERT INTO feedback (id, type, title, message, email, language, user_id, page, app_version, user_agent, screen_size, created_at)
VALUES (gen_random_uuid(), 'bug', 'Player hangs', 'Stuck on card 3', 'guest@example.com', 'en', NULL, '/player', '1.0.0', 'Mozilla/5.0', '1440x900', now());
```

---

#### List feedback (admin)

- **Service:** `listFeedback()` — [feedback.service.ts](../src/modules/feedback/feedback.service.ts)
- **Route:** `GET /api/v1/admin/feedback` (`users:manage`; filters `type`, `unread=true`; 5 per page by default)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `feedback` | READ | one page of rows, filtered by `type` and by `read_at IS NULL` when `unread=true`, newest first by `created_at` (`id` breaks ties) |
| `feedback` | READ (count) | the filtered total; `counts.all` over every row and `counts.unread` over rows with `read_at IS NULL`, whatever the filters |

```sql
SELECT id, type, title, created_at FROM feedback
WHERE type = 'bug' AND read_at IS NULL
ORDER BY created_at DESC, id DESC
LIMIT 5 OFFSET 0;
```

---

#### Open feedback (admin)

- **Service:** `getFeedback()` — [feedback.service.ts](../src/modules/feedback/feedback.service.ts)
- **Route:** `GET /api/v1/admin/feedback/:id` (`users:manage`)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `feedback` | READ | the row (404 when missing) |
| `feedback` | UPDATE | `read_at` = now, only while `read_at` is NULL; an already read message is not written |

---

#### Mark feedback read or unread (admin)

- **Service:** `setFeedbackRead()` — [feedback.service.ts](../src/modules/feedback/feedback.service.ts)
- **Route:** `PATCH /api/v1/admin/feedback/:id/read` (`users:manage`; body `{ read }`)
- **Transaction:** no

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `feedback` | READ | the row (404 when missing) |
| `feedback` | UPDATE | `read_at` = now when `read` is true and the message was unread (a read message keeps its first read time); `read_at` = NULL when `read` is false |

```sql
UPDATE feedback SET read_at = NULL WHERE id = '<feedback_id>';   -- Mark as unread
```

---

#### Reply to feedback (admin)

- **Service:** `replyToFeedback()` — [feedback.service.ts](../src/modules/feedback/feedback.service.ts)
- **Route:** `POST /api/v1/admin/feedback/:id/reply` (`users:manage`; body `{ title, message }`: `title` 3–80 and `message` 5–2000 characters after trimming, 422 on the field otherwise)
- **Transaction:** no; each write is one statement

| Table | Operation | Columns set |
|-------|-----------|-------------|
| `feedback` | READ | the row (404 when missing; 409 when `replied_at` is already set) |
| `feedback` | UPDATE (claim) | `reply_title`, `reply_message`, `replied_at` = now, `replied_by_id` = the admin; only while `replied_at` is NULL, so a second reply at the same moment gets 409 |
| `feedback` | UPDATE (release) | `reply_title`, `reply_message`, `replied_at`, `replied_by_id` back to NULL; only when the mail fails, and only for this claim |

**Side effect (not DB):** the reply is mailed through `lib/mailer.ts` to `feedback.email`, after the claim and before the response, in the language stored in `feedback.language` (`uk` or `en`). The admin's title and message go out as written. If the release write itself fails, the message stays marked as replied with no mail sent.

```sql
UPDATE feedback
SET reply_title = 'Re: Player hangs', reply_message = 'Fixed in the next release.', replied_at = now(), replied_by_id = '<admin_user_id>'
WHERE id = '<feedback_id>' AND replied_at IS NULL;
```

---

### 3.7 Seed (dev/bootstrap only)

- **Scripts:** [prisma/seed-base.ts](../prisma/seed-base.ts) (roles, permissions) and [prisma/seed-dev.ts](../prisma/seed-dev.ts) (dev admin)
- **Trigger:** `npm run db:seed:base` and `npm run db:seed:dev` (not an HTTP API)

| Step | Table | Operation | Columns set |
|------|-------|-----------|-------------|
| Permissions loop | `permissions` | UPSERT | `code`, `name`, `description` |
| Roles loop | `roles` | UPSERT | `code`, `name`, `description` |
| Role-permissions loop | `role_permissions` | UPSERT | `role_id`, `permission_id` |
| Admin user (if missing) | `users` | INSERT | `email`, `password_hash`, `display_name`, `email_verified_at` |
| Admin user (if missing) | `user_roles` | INSERT | `user_id`, `role_id` (admin role) |

---

## 4. Cascade and delete side effects

Use this when planning DELETE queries or understanding orphaned data.

```mermaid
flowchart TD
    deleteCategory["DELETE categories"]
    stopCategory["RESTRICT — blocked if topics exist"]
    deleteTopic["DELETE topics"]
    deleteEntity["DELETE entities"]
    entityBlocks["DELETE entity_blocks CASCADE"]
    listRows["DELETE list_block_rows CASCADE"]
    deleteUser["DELETE users — no API today"]
    userRoles["DELETE user_roles CASCADE"]
    categories["DELETE categories CASCADE"]
    mediaAssets["DELETE media_assets CASCADE"]
    resetTokens["DELETE password_reset_tokens CASCADE"]
    verifyTokens["DELETE email_verification_tokens CASCADE"]
    changeTokens["DELETE email_change_tokens CASCADE"]
    dailyActivity["DELETE user_daily_activity CASCADE"]
    feedbackNull["UPDATE feedback SET NULL user_id, replied_by_id"]

    deleteCategory -->|"topics.category_id ON DELETE RESTRICT"| stopCategory
    deleteTopic --> deleteEntity
    deleteEntity --> entityBlocks
    entityBlocks --> listRows
    deleteUser --> userRoles
    deleteUser --> categories
    deleteUser --> mediaAssets
    deleteUser --> resetTokens
    deleteUser --> verifyTokens
    deleteUser --> dailyActivity
    deleteUser --> changeTokens
    deleteUser --> feedbackNull
```

| Parent DELETE | Child effect | FK rule |
|---------------|--------------|---------|
| `users` | `user_roles`, `password_reset_tokens`, `email_verification_tokens`, `email_change_tokens`, `categories`, `media_assets`, `user_daily_activity` | CASCADE |
| `users` | `feedback.user_id`, `feedback.replied_by_id` (the messages stay) | SET NULL |
| `categories` | `topics` | **RESTRICT** (app also blocks if topics exist) |
| `topics` | `entities` → `entity_blocks` → `list_block_rows` | CASCADE chain |
| `entities` | `entity_blocks` → `list_block_rows` | CASCADE chain |
| `entities` (app code, after the delete) | `media_assets` + stored file, only when no block references them | app-level, not FK |
| `entity_blocks` | `list_block_rows` | CASCADE |
| `entities` / `topics` / `categories` | `user_daily_activity` is **not** affected — history is per user, not per card | — |
| `entities` / `topics` / `categories` | `users.first_entity_created_at` is **not** affected: the onboarding flag is sticky | — |
| `media_assets` | `entity_blocks.media_asset_id` | SET NULL (block kept, reference cleared) |

---

## 5. Column usage matrix

Every column across all 17 tables, and how the application uses it today.

**Legend:** ✅ Written by app · 👁 Read only · ⚙ Auto/default · 🌱 Seed only · ➕ Create-only · ⬆ Increment-only · ❌ Unused

### `users`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ | PK, referenced by FKs |
| `email` | ✅ | Set at register; changed by confirmEmailChange (to the address of the confirmed link) |
| `password_hash` | ✅ | register, resetPassword, changePassword |
| `display_name` | ✅ | register, updateUser (admin), updateProfile (`NULL` when the name is empty) |
| `is_active` | ✅ 👁 | updateUser (admin); default true on register; read on every authenticated request (session check) |
| `token_version` | ✅ 👁 | resetPassword, changePassword, logoutEverywhere, confirmEmailChange and updateUser when the roles change (+1); read at login (JWT `ver`) and on every authenticated request (session check) |
| `email_verified_at` | ✅ 👁 🌱 | verifyEmail and resetPassword (set once, while NULL), confirmEmailChange (set to now); migration `verify_existing_users` set it for accounts older than verification; seed sets it for the dev admin; read by login (unverified → 401), for `emailVerified` in the profile and by resendVerification; NULL on register |
| `first_entity_created_at` | ✅ 👁 | createEntity and createFirstEntity (set once, only while `NULL`); read by `GET /stats/library` as `firstEntityCreated`. Never cleared. Backfilled by the onboarding migration |
| `player_opened_at` | ✅ 👁 | Mark Player opened (`POST /player/opened`, set once, only while `NULL`); read by `GET /stats/library` as `playerOpened`. Backfilled by the onboarding migration |
| `language` | ✅ 👁 ⚙ | register (the body's `language`, else `uk`) and updateSettings (`PATCH /auth/me/settings`); read into `settings.language` on every profile response. Default `uk`; accounts that existed before the column got `uk` from that default |
| `created_at` | ⚙ 👁 | Default; exposed in admin user list and as `createdAt` on `GET /auth/me` |
| `updated_at` | ⚙ | Auto on user UPDATE |

### `roles`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | 🌱 👁 | Seed; read at login for RBAC |
| `code` | 🌱 👁 | e.g. `user`, `admin` |
| `name` | 🌱 | Seed only |
| `description` | 🌱 | Seed only |
| `created_at` | 🌱 ⚙ | Seed only |

### `permissions`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | 🌱 👁 | Seed; read at login |
| `code` | 🌱 👁 | e.g. `content:manage_own` |
| `name` | 🌱 | Seed only |
| `description` | 🌱 | Seed only |

### `role_permissions`

| Column | Usage | Notes |
|--------|-------|-------|
| `role_id` | 🌱 👁 | Seed; read at login |
| `permission_id` | 🌱 👁 | Seed; read at login |

### `user_roles`

| Column | Usage | Notes |
|--------|-------|-------|
| `user_id` | ✅ 👁 | register, updateUser (admin) |
| `role_id` | ✅ 👁 | register, updateUser (admin) |

### `password_reset_tokens`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `user_id` | ✅ 👁 | forgotPassword |
| `token_hash` | ✅ 👁 | forgotPassword (insert), resetPassword (lookup) |
| `expires_at` | ✅ 👁 | forgotPassword |
| `used_at` | ✅ 👁 | resetPassword, changePassword (every unused token of the user) |
| `created_at` | ⚙ | Default on insert |

**Gap:** expired/used tokens are never deleted — table grows over time.

### `email_verification_tokens`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `user_id` | ✅ 👁 | register, resendVerification (insert), verifyEmail (read) |
| `token_hash` | ✅ 👁 | register, resendVerification (insert), verifyEmail (lookup) |
| `expires_at` | ✅ 👁 | register, resendVerification (insert), verifyEmail (check) |
| `used_at` | ✅ 👁 | verifyEmail (this token, then every unused token of the user) |
| `created_at` | ⚙ | Default on insert |

**Gap:** expired/used tokens are never deleted — table grows over time.

### `email_change_tokens`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | PK; the claim in confirmEmailChange works on it |
| `user_id` | ✅ 👁 | requestEmailChange, resendEmailChange (insert); resendEmailChange, cancelEmailChange and confirmEmailChange (spend the older links); getCurrentUser (`pendingEmail`) |
| `token_hash` | ✅ 👁 | requestEmailChange, resendEmailChange (insert); confirmEmailChange (lookup) |
| `new_email` | ✅ 👁 | requestEmailChange, resendEmailChange (insert, lowercased); resendEmailChange and getCurrentUser (`pendingEmail`) read it; confirmEmailChange copies it to `users.email` |
| `expires_at` | ✅ 👁 | Insert (now + 24 hours); checked by confirmEmailChange, resendEmailChange and the pending lookup |
| `used_at` | ✅ 👁 | requestEmailChange, resendEmailChange, cancelEmailChange; confirmEmailChange (the claim, then every other unused token of the user) |
| `created_at` | ⚙ 👁 | Default on insert; orders the pending lookup (the newest unused row) |

**Cleanup:** the token cleanup (see Token cleanup under Register user) deletes expired rows, used or not. It runs on about 1 in 100 change requests and resends, so an expired row can stay until then.

### `rate_limit_buckets`

| Column | Usage | Notes |
|--------|-------|-------|
| `key` | ✅ 👁 | `<limiter>:<sha256>`, written by every rate-limited auth route |
| `hits` | ✅ 👁 | +1 per request, reset to 1 when the window ends; −1 after a successful login |
| `reset_at` | ✅ 👁 | End of the current window; expired rows are pruned on about 1 in 100 increments |

### `categories`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `user_id` | ✅ 👁 | createCategory; createFirstEntity (when the user has no topic) |
| `name` | ✅ 👁 | createCategory, updateCategory; createFirstEntity (when the user has no topic) |
| `position` | ✅ ➕ 👁 | Set on create (`max+1`); no reorder API |
| `created_at` | ⚙ 👁 | |
| `updated_at` | ⚙ | Auto on UPDATE |

### `topics`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `category_id` | ✅ 👁 | createTopic; createFirstEntity (when the user has no topic) |
| `name` | ✅ 👁 | createTopic, updateTopic; createFirstEntity (when the user has no topic) |
| `position` | ✅ ➕ 👁 | Set on create; no reorder API |
| `created_at` | ⚙ 👁 | |
| `updated_at` | ⚙ | Auto on UPDATE |

### `entities`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `topic_id` | ✅ 👁 | createEntity, createFirstEntity |
| `title` | ✅ 👁 | createEntity, createFirstEntity, updateEntity |
| `position` | ✅ ➕ 👁 | Set on create; no reorder API |
| `revised_count` | ⬆ 👁 | reviseEntity only |
| `skipped_count` | ⬆ 👁 | skipEntity only |
| `schedule_count` | ✅ ⬆ | Initial value on createEntity and createFirstEntity; +1 in reviseEntity; category `completion` only, not exposed in DTOs |
| `recalled_since` | ✅ | reviseEntity reads it after a successful claim and sets it to the local day where null, to count the series; skipEntity sets it to NULL. Not in any DTO |
| `last_revised_on` | ✅ 👁 | reviseEntity claims it for the local day; skipEntity moves it to the local day only where it is null or earlier. `answeredToday` in `POST /player/batch` is derived from it |
| `memory_state` | ✅ ⚙ | Default `new` on INSERT; reviseEntity (after a successful claim) and skipEntity set `learning` or `memorized`. Not in any DTO |
| `next_on` | ✅ | NULL on INSERT; reviseEntity (after a successful claim) and skipEntity set it. Not in any DTO |
| `visibility` | ✅ 👁 | updateEntity, setEntityVisibility, setTopicVisibility; default `included` on create |
| `recall_mode` | ✅ 👁 | createEntity, createFirstEntity, updateEntity (the "Term first" switch); default `true` on create and in the migration. The Player reads it: `true` hides the blocks until "Show answer" |
| `created_at` | ⚙ 👁 | |
| `updated_at` | ⚙ | Auto on UPDATE |

### `user_daily_activity`

| Column | Usage | Notes |
|--------|-------|-------|
| `user_id` | ✅ 👁 | PK part; acting user (`req.user.id`); CASCADE on user delete |
| `activity_date` | ✅ 👁 | PK part; `DATE` in the user's local timezone (`X-Timezone`) |
| `revised_count` | ⬆ 👁 | reviseEntity only |
| `skipped_count` | ⬆ 👁 | skipEntity only |
| `recalled_count` | ⬆ 👁 | reviseEntity only, once per card per local day (after a successful claim); read by getScore. skipEntity never lowers it |
| `updated_at` | ⚙ | Auto on UPSERT |

Future per-day metrics: add counter columns (default `0`) and increment them in `recordDailyActivity`.

### `entity_blocks`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `entity_id` | ✅ 👁 | replaceBlocks |
| `block_type` | ✅ 👁 | replaceBlocks (`text`, `code`, `image`, `list`, `link`) |
| `position` | ✅ 👁 | replaceBlocks (0–19 per card) |
| `content_json` | ✅ 👁 | text/code/list/link blocks in replaceBlocks |
| `media_asset_id` | ✅ 👁 | image blocks in replaceBlocks |
| `created_at` | ⚙ 👁 | |
| `updated_at` | ⚙ | Auto on block INSERT (replaceBlocks) |

### `list_block_rows`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | |
| `block_id` | ✅ 👁 | replaceBlocks |
| `position` | ✅ 👁 | replaceBlocks (0-based index) |
| `left_value` | ✅ 👁 | replaceBlocks |
| `right_value` | ✅ 👁 | replaceBlocks |

### `media_assets`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | uploadMedia; referenced by entity_blocks |
| `user_id` | ✅ 👁 | uploadMedia |
| `storage_key` | ✅ 👁 | uploadMedia |
| `mime_type` | ✅ 👁 | uploadMedia |
| `byte_size` | ✅ 👁 | uploadMedia |
| `original_filename` | ✅ 👁 | uploadMedia |
| `created_at` | ⚙ 👁 | |

**Gap:** insert-only — no delete API; orphaned assets possible.

### `feedback`

| Column | Usage | Notes |
|--------|-------|-------|
| `id` | ⚙ 👁 | PK; the admin list and the opened message |
| `type` | ✅ 👁 | createFeedback (`idea`, `bug`, `other`); filter in listFeedback |
| `title` | ✅ 👁 | createFeedback |
| `message` | ✅ 👁 | createFeedback |
| `email` | ✅ 👁 | createFeedback (the guest's email, or the account's); reply recipient |
| `language` | ✅ 👁 | createFeedback (the body's `language`, else `uk`); language of the reply email |
| `user_id` | ✅ 👁 ⚙ | createFeedback (the signed-in user, else NULL); SET NULL when the account is deleted |
| `page` | ✅ 👁 | createFeedback, for type `bug` only |
| `app_version` | ✅ 👁 | createFeedback, for type `bug` only |
| `user_agent` | ✅ 👁 | createFeedback, for type `bug` only |
| `screen_size` | ✅ 👁 | createFeedback, for type `bug` only |
| `read_at` | ✅ 👁 | getFeedback (set once while NULL), setFeedbackRead (set or NULL); unread count and filter |
| `reply_title` | ✅ 👁 | replyToFeedback (claim; cleared again if the mail fails) |
| `reply_message` | ✅ 👁 | replyToFeedback (claim; cleared again if the mail fails) |
| `replied_at` | ✅ 👁 | replyToFeedback (claim); a message is answered once while this is set |
| `replied_by_id` | ✅ 👁 | replyToFeedback (claim); SET NULL when the admin's account is deleted |
| `created_at` | ⚙ 👁 | Default; newest-first order in listFeedback |

**Gap:** no delete API, and no way to edit a sent reply.

---

## 6. Missing operations (schema supports, app does not expose)

| Operation | Relevant columns/tables |
|-----------|-------------------------|
| Delete user | `users` + CASCADE to `user_roles`, `categories`, `media_assets`, `password_reset_tokens`, `email_verification_tokens`, `email_change_tokens`, `user_daily_activity` |
| Create user (admin) | `users`, `user_roles` |
| Reorder categories/topics/cards | `categories.position`, `topics.position`, `entities.position` |
| Delete media asset | `media_assets` (+ stored file); no endpoint, assets are deleted only with their card today |
| RBAC management | `roles`, `permissions`, `role_permissions` |

---

## 7. How to keep this document updated

1. **New or changed write in a service** — add or update the matching operation block in §3. Include route, transaction flag, tables, columns, and an SQL sketch if non-obvious.
2. **Prisma migration** — refresh §5 column matrix from [schema.prisma](../prisma/schema.prisma). Add new tables/columns; mark removed ones.
3. **New cascade behavior** — update §4 diagram and FK table.
4. **Cross-link** — ensure [ARCHITECTURE.md](./ARCHITECTURE.md) still links here under Related docs.

**Files to check when auditing writes:**

```
backend/src/modules/auth/auth.service.ts
backend/src/modules/auth/account.service.ts
backend/src/lib/rate-limit.ts
backend/src/modules/users/users.service.ts
backend/src/modules/categories/categories.service.ts
backend/src/modules/topics/topics.service.ts
backend/src/modules/entities/entities.service.ts
backend/src/modules/media/media.service.ts
backend/src/modules/feedback/feedback.service.ts
backend/prisma/seed-base.ts
backend/prisma/seed-dev.ts
```

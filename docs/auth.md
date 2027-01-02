# Auth

How RemindMe signs users in and manages accounts: create account, verify email, sign in and out, forgot and reset password, profile, change email and password, delete account. Custom code on Express, Prisma and bcrypt, no auth library. Why it is built this way: [decisions/auth.md](agile/decisions/auth.md). Frontend layout: [frontend/docs/ARCHITECTURE.md](../frontend/docs/ARCHITECTURE.md). Tables written by each action: [backend/docs/DATA.md](../backend/docs/DATA.md).

## 1. Session

- **Cookie** `remindme_token`: a JWT, `httpOnly` (no JavaScript access), `SameSite=lax`, `Secure` in production, path `/`, `maxAge` 7 days. The JWT expires after `JWT_EXPIRES_IN` (default 7d). The browser sends it with every API call (`withCredentials`).
- **Set** by login, by `POST /me/password` (for the browser that changed the password), and by `POST /confirm-email-change` when that browser is signed in as the user whose email changed. **Cleared** by `POST /logout`, `POST /logout-all` and `DELETE /me`. Registration, verify-email, reset-password and opening any link start no session.
- **Payload**: `sub`, `roles`, `permissions`, `ver` (the user's `token_version` when issued). Roles come from the token, not the database. An admin's change to a user's roles bumps `token_version`, ending that user's sessions; the next sign-in carries the new roles. Saving the same roles changes nothing.
- **Each protected request** verifies the JWT and loads the user. It answers `401` when the user is missing or inactive, or when `ver` differs from `token_version`. A token without `ver` counts as 0. `POST /confirm-email-change` reads the cookie if present and ignores an invalid one.
- **Sessions end** when `token_version` goes up: password reset, password change, confirmed email change, log out everywhere, role change. A password change keeps the browser that made it signed in, and a confirmed email change keeps the browser that opened the link if it is signed in as that user. Both re-issue that browser's cookie.
- **Logout** clears this browser's cookie only; the JWT stays valid until it expires (see §9). Passwords use bcrypt, cost 12.
- **Email tokens** (verify, reset, email change) are 32 random bytes, sent as 64 hex characters only in the email. The database stores their SHA-256. Each is single use. Lifetimes: verify 24 h, reset 1 h, email change 24 h. About 1 in 100 new email tokens also deletes every expired email token of all three kinds, used or not. Used tokens stay until they expire, so a used verification link can still answer "already verified" for up to 24 h.
- **After the response**: the registration email, the forgot-password lookup and email, resends, the change-email link and the notices run through `runInBackground` (`lib/background.ts`; on Vercel `waitUntil` keeps them alive). A failed send is only logged.

## 2. Pages and route guards

| URL | Shows |
|---|---|
| `/?auth=login`, `register`, `forgot`, `check-email` | Home with the auth dialog on that view; the header **Log in** button opens sign-in |
| `/auth/verify-email?token=…` | Verifies on open; on success goes to Home with the sign-in view open. Open to everyone |
| `/auth/reset-password?token=…` | New-password form. Open to everyone |
| `/auth/confirm-email-change?token=…` | Confirms the new email on open. Goes to `/account` if the browser still has a session (also when signed in as someone else), else `/?auth=login`. Open to everyone |
| Any app page (`/categories`, `/player`, `/account`, …) | Guests go to `/?auth=login&redirect=<that page>`; signing in opens that page |

`/auth/login` and `/?login=true` are old links; both open the sign-in view.

`redirect` is kept only if it is a same-site path: one leading `/`, no `//`, no backslash, no whitespace (`getSafeRedirect`). Anything else is dropped. It is checked when read and again in the login hook.

The check-email view's **Resend link** form is prefilled with the address just registered, the one typed on sign-in (**Send a new link**), or the one typed on create account (its `409` toast). The address lives in history state, not the URL, so a reload keeps it. Other entries leave the field empty.

**Guards** run on every navigation: the root route, then the `_app` layout for app pages.

- The root fetches `GET /auth/me`. A guest's `401` is cached as `null`, so guests aren't refetched on each navigation. Keep it that way: an errored query with no data refetches on every hover preload, which unmounts the sign-in dialog in a loop.
- Public pages open for everyone: `/`, `/about`, `/feedback`, `/how-it-works` and the three link pages above.
- A guest on any other page goes to `/?auth=login&redirect=<that page>`. A signed-in user on another `/auth/*` page goes to `/`.
- An address no route matches shows the 404 page to guests and users alike, with no redirect.
- There is no "please verify" notice: unverified accounts can't sign in, so every session belongs to a verified user.

## 3. Flows

### Create account and verify

`POST /register` `{ email, password, displayName?, language? }`:

- A common password answers `422` on `password` before the lookup. A taken email answers `409`, and so does the slower of two sign-ups at once (Prisma `P2002` on the unique index is caught).
- One write creates the user unverified, with its language (the UI language at sign-up, default `uk`, so its mails and account open in it) and one verification token.
- Answers `201` `{ message }`, no cookie, no user. The dialog switches to **Check your email**. If the email fails, **Resend link** is there.

`POST /verify-email` `{ token }`, sent once when the link's page opens:

- A valid token of an unverified, active account sets `email_verified_at` and spends every unused verification link of the user. Answers `200` "Email verified. Sign in to continue.", no cookie. The page opens Home with the sign-in view.
- A link of an already verified account answers `200` "Email already verified. Sign in to continue." and changes nothing. This covers a second open, a mail scanner that opened it first, and an account verified another way. Two requests with one link at once: the first verifies, the second gets "already verified".
- An unknown link, a link of a deactivated account, or a used or expired link of an unverified account answers `400` "Invalid or expired verification token". The page shows it in red with **Get a new link** and **Sign in**.
- Why the link doesn't sign in: "Links never sign in" in [decisions/auth.md](agile/decisions/auth.md#sessions-and-sign-in).

An unverified account that signs in gets `401` "Invalid email or password", the same as a wrong password. The sign-in form always shows **Didn't get the verification email? Send a new link**.

`POST /resend-verification` `{ email }` (guests) answers `200` with the same message for every email, before the lookup. An active, unverified account gets a new token (24 h) and email; any other address gets nothing. Older links keep working until they expire or are used.

### Sign in and out

`POST /login` `{ email, password }`:

- Looks up the lowercased email and always runs one bcrypt compare: against the user's hash, or a fixed dummy hash when there is no such user. Unknown email, wrong password, inactive account and unverified email all answer `401` "Invalid email or password", in the same time. Why: [decisions/auth.md](agile/decisions/auth.md#sessions-and-sign-in).
- On success it signs the JWT, sets the cookie and returns the `User` (no token in the body).
- The frontend drops every cached query except the current user's, so no earlier account's data shows on this tab (`clearSessionQueries`). Then it caches the user and opens the `redirect` page or Home.

`POST /logout` clears this browser's cookie; other devices stay signed in, deliberately. The frontend sets the cached user to `null` and goes to `/`.

`POST /logout-all` (user menu, after a confirm dialog) bumps `token_version`, so every session on every device ends, this one included. Use it when a device is lost or a session may have been copied.

### Forgot and reset password

`POST /forgot-password` `{ email }` answers `200` with the same message for every email, before the lookup. Afterwards an active account gets a reset token (1 h) and an email. A deactivated account gets nothing.

`POST /reset-password` `{ token, password }`:

- A common password answers `422` on `password` before the link is looked up, so the link stays unused.
- An unknown, used or expired token, or a deactivated account, answers `400` "Invalid or expired reset token".
- In one transaction the link is claimed (`updateMany … where used_at IS NULL`), so a second request with the same link waits, then gets `400`: one link sets one password. Every unused reset link of the user is spent, the password is replaced, `token_version` goes up (every session ends), and an unverified email becomes verified. The link proves the user reads that inbox, so an account whose verification link was lost can still be recovered.
- Answers `200`, no cookie. The frontend drops the per-user caches, makes the tab a guest, toasts and opens sign-in.

### Profile and settings (signed in)

- `PATCH /me` `{ displayName }`: trimmed, max 100 characters; empty saves no name. The returned user replaces the cached one. Sessions and the email are unaffected.
- `PATCH /me/settings` `{ language }` (`uk` or `en`; at least one key): the page switches at once; a failed save switches back and toasts. No session changes, because a language is not a credential. A guest's choice stays in the browser.

### Change email (signed in)

- `POST /me/email-change` `{ newEmail, currentPassword }`: the password is checked first (`422` on `currentPassword`), so nobody learns whether an address is registered without it. The address must differ from the current one (`409` `auth.email_unchanged`) and must not be registered (`409` `auth.email_already_registered`). A link (24 h) goes to the **new** address; the account keeps its email until it is opened.
- One request is pending at a time. A new request, or `POST /me/email-change/resend` (same address, fresh link), spends the older links. Resend answers `404` when nothing is pending. `DELETE /me/email-change` spends every unused link and answers `200` even when nothing is pending.
- `GET /me` returns the pending address as `pendingEmail` (the newest unused, unexpired link), so the banner survives a reload.
- `POST /confirm-email-change` `{ token }` (public) switches the email, marks it verified, bumps `token_version` (every session ends) and emails a notice to the **old** address. The link works once. Unknown, used or expired links, and links of deactivated accounts, answer `400`. If another account took the address meanwhile, the change rolls back (the link stays unused) and the answer is `409`.
- A browser that opened the link keeps its session only if signed in as the same user; the route then sets a cookie with the new `token_version`. A browser signed in as someone else keeps its session untouched.

### Change password (signed in)

`POST /me/password` `{ currentPassword, newPassword }` is checked in order: wrong current password `422` on `currentPassword`; new password equal to the current one `422` on `newPassword`; new password on the common-password list `422` on `newPassword`.

Then, in one transaction, the hash is replaced only if `token_version` is still the value read at the start. A parallel change that already bumped it (password, reset, email, log out everywhere) makes this request answer `401` with nothing written. Otherwise `token_version` goes up and every unused reset link is spent, so an older link can't undo the change. Other sessions end; this browser gets a new cookie and stays signed in. A notice goes to the account address after the response.

### Delete account (signed in)

`DELETE /me` `{ currentPassword, confirmEmail }`:

- The password is checked (`422` on `currentPassword`). `confirmEmail` must equal the account email, ignoring case (`422` on `confirmEmail`), so a stray click can't delete the account.
- The last active admin can't delete themselves (`409`), so someone always keeps `users:manage`.
- In one batch transaction: topics first (their cards, blocks and list rows cascade), then categories, then the user (roles, tokens, media rows and daily activity cascade). Stored image files go after the commit; a failed removal is only logged. Why a batch: [decisions/auth.md](agile/decisions/auth.md#account-settings).
- Answers `200` and clears the cookie. Other sessions of the user fail at their next request, since the user row is gone. No email is sent. The frontend clears the session queries and goes to `/`.

## 4. Sessions that end while a tab is open

A session can end elsewhere: log out everywhere, a reset, a password or email change on another device, a role change, or an expired cookie. This tab finds out on its next request.

- A `401` from any API call outside `/auth` (`lib/api-client.ts`), or from a signed-in `/auth` call (`PATCH /auth/me`, `PATCH /auth/me/settings`, `/auth/me/email-change*`, `POST /auth/me/password`), makes the tab a guest, drops the per-user caches, toasts "Your session has ended. Sign in again." and opens sign-in with `redirect` set to the current page.
- Other `/auth` calls are excluded: `GET /auth/me` for a guest, a wrong password on login, and the signed-in `DELETE /auth/me` and `POST /auth/logout-all`. For those two, a `401` means the session already ended, and the tab is not made a guest.
- The failed request's own error toast is skipped (the error carries a `sessionEnded` flag), so the user sees one message. A burst of failures acts once, since the tab is a guest after the first.

## 5. Validation

Shared rules live in `packages/contracts/src/auth.ts` (imports only zod). The API validates each body with them; the forms use the same rules with translated messages.

| Field | Rule |
|---|---|
| Email | Valid address, trimmed, max 100; stored lowercase |
| New password (register, reset, change) | 6–20 characters, at most 72 UTF-8 bytes, not on the common-password list |
| Current password (login, change email, delete account, change password) | 6–20 characters only |
| Display name | Trimmed, max 100; empty means no name |
| Language | `uk` or `en` |
| Token | Non-empty |

- **The byte limit** exists because bcrypt reads only 72 bytes ([decisions/auth.md](agile/decisions/auth.md#passwords)). Zod counts characters, so 20 emoji are 80 bytes and fail with "Password is too long: emoji count as more than one character". Only 19 or 20 emoji hit it in practice.
- **Current-password fields** use the length rule only, since they match the stored hash. A byte or common-password check there could lock out an existing account. Login therefore refuses a password over 20 characters set under the old 8–64 rule (see §9).
- **Common passwords**: the whole password, ignoring case, on the `passwords-common` list of `@zxcvbn-ts/language-common`. The API refuses it for register, reset and change; the forms check the same list, loaded on first use, and let it through if the list can't load (the API still refuses). Login never checks it. Why: [decisions/auth.md](agile/decisions/auth.md#passwords).
- **Forms** (`features/auth/schemas.ts`) add a "passwords match" check to create account and reset. The common-password check is async, so tests use `parseAsync` or `safeParseAsync`; zod throws on a sync parse.
- Invalid bodies answer `422` with `errors: [{ field, message }]`; every registered input shows its error.

## 6. API

All paths are under `/api/v1/auth`. Bodies are JSON. Errors are `{ message, messageKey, code, errors? }`; anything unexpected is `500 INTERNAL_ERROR`. `User` is what login and `GET /me` return: `id`, `email`, `displayName`, `emailVerified`, `createdAt`, `pendingEmail`, `settings` (`language`), `roles`, `permissions`.

| Endpoint | Auth | Success | Errors |
|---|---|---|---|
| `POST /register` | none | `201` `{ message }`, no cookie | `409` email taken · `400` `user` role missing (run `db:seed:base`) · `422` invalid body, or a common password (`password`) · `429` |
| `POST /login` | none | `200` `User` + cookie | `401` wrong credentials, inactive, or unverified · `422` · `429` |
| `POST /logout` | none | `200` `{ message }`, cookie cleared | — |
| `POST /logout-all` | cookie | `200` `{ message }`, cookie cleared; every session ends | `401` |
| `GET /me` | cookie | `200` `User` | `401` no cookie, or invalid or revoked session |
| `PATCH /me` | cookie | `200` `User` | `401` · `422` (name over 100 characters) |
| `PATCH /me/settings` | cookie | `200` `User`; no session change | `401` · `422` (language other than `uk`/`en`, or empty body) |
| `DELETE /me` | cookie | `200` `{ message }`; account and library deleted; cookie cleared | `401` · `409` last active admin · `422` wrong password (`currentPassword`) or `confirmEmail` mismatch · `429` |
| `POST /me/password` | cookie | `200` `{ message }`; other sessions end; this browser gets a new cookie | `401` (also after a parallel change; nothing written) · `422` wrong password (`currentPassword`), or new password equal to it or common (`newPassword`) · `429` |
| `POST /me/email-change` | cookie | `200` `{ message }`; link to the new address | `401` · `409` current or already registered address · `422` wrong password (`currentPassword`) or invalid address · `429` |
| `POST /me/email-change/resend` | cookie | `200` `{ message }`; older link stops | `401` · `404` nothing pending · `429` |
| `DELETE /me/email-change` | cookie | `200` `{ message }`, also when nothing is pending | `401` |
| `POST /forgot-password` | none | `200` `{ message }`, same for every email | `422` · `429` |
| `POST /reset-password` | none | `200` `{ message }`; every session ends; email verified | `400` unknown, used or expired token; deactivated account; link claimed by a parallel request · `422` common password (`password`) |
| `POST /verify-email` | none | `200` `{ message }`, no cookie: "Email verified" or "Email already verified" | `400` unknown token, deactivated account, or used or expired token of an unverified account · `422` |
| `POST /resend-verification` | none | `200` `{ message }`, same for every email | `422` · `429` |
| `POST /confirm-email-change` | optional cookie | `200` `{ message }`; other sessions end; the same user's browser gets a new cookie | `400` unknown, used or expired link, or deactivated account · `409` address taken meanwhile · `422` |

## 7. Rate limits

Going over a limit answers `429` `TOO_MANY_REQUESTS` "Too many attempts. Please try again later.", with `Retry-After` in seconds. The check runs before validation, so a blocked request never reaches the service. Forms show it as a toast.

| Endpoint | Limit | Counted per |
|---|---|---|
| `POST /login` | 5 failed per 15 min | IP + email |
| | 20 failed per 15 min | IP |
| `POST /register` | 10 per hour, every attempt | IP |
| `POST /forgot-password` | 5 per hour | email (IP if no email) |
| | 10 per hour | IP |
| `POST /resend-verification` | 5 per hour | email (IP if no email) |
| | 10 per hour | IP |
| `POST /me/email-change` and `/resend` | 5 per hour, shared | signed-in user |
| `POST /me/password` | 5 failed per 15 min | signed-in user |
| `DELETE /me` | 5 failed per 15 min | signed-in user |

- **"Failed"** means any error response. Successes don't use up a login attempt. A sign-in on an unverified account counts. There is no per-email-only limit, so a stranger can't lock the owner out from another IP. Why: [decisions/auth.md](agile/decisions/auth.md#sessions-and-sign-in).
- Forgot-password and resend can each send mail, so they are capped per address too. The `429` doesn't depend on whether the account exists.
- **Not limited**: verify-email, reset-password and confirm-email-change (256-bit tokens can't be guessed), logout, and cancelling an email change.
- **Counters** live in Postgres (`rate_limit_buckets`), because each Vercel instance has its own memory. A key is the limiter name plus the SHA-256 of the client key, so no raw email is stored. Expired rows are deleted on about 1 in 100 requests.
- **IP** is `req.ip` with Express `trust proxy` set to one hop (Vercel's proxy). IPv6 is grouped by /56.
- **Locally**, a tripped limit stays until its window ends. Clear it with `DELETE FROM rate_limit_buckets;` (for example in `npm run db:studio`).

## 8. Emails

Each email goes to the account's language (`uk` or `en`). Links and the logo come from `APP_URL`, which must be a public origin in production, because mail clients fetch the logo.

| Email | Sent to | Link | Expires |
|---|---|---|---|
| Verify your email for RemindMe | the account | `/auth/verify-email?token=…` (verifies only) | 24 h |
| Reset your RemindMe password | the account | `/auth/reset-password?token=…` | 1 h |
| Confirm your new RemindMe email address | the **new** address | `/auth/confirm-email-change?token=…` | 24 h |
| Your RemindMe email address was changed | the **old** address | `/?auth=login` | — |
| Your RemindMe password was changed | the account | `/?auth=login` | — |

`MAIL_DRIVER`:

- `console` (default): the whole email, link included, is logged to the backend terminal.
- `mailpit`: delivered to the local Mailpit inbox at `MAILPIT_URL` (default `http://localhost:8025`).
- `resend`: production. Needs `RESEND_API_KEY`, `MAIL_FROM` and a public `APP_URL`.

With `NODE_ENV=production` the backend refuses to start unless `MAIL_DRIVER=resend` (`config/env.ts`), because `console` would write raw reset and verification tokens to the server logs.

**Catching emails locally (Mailpit):** run `docker compose up -d` in `backend/`, set `MAIL_DRIVER=mailpit` in `backend/.env` and restart `npm run dev:backend`. Register, or use **Forgot password**, then open `http://localhost:8025` and click the button. With `console`, copy only the `http://…?token=<64 hex>` part of the logged link.

## 9. Known gaps

Accepted trade-offs and things not built. When one is fixed, delete it.

- **A stranger can register your email.** If you open the link anyway, the account is verified with the stranger's password, and they can sign in until you reset it. Without that password you can't use it, so **Forgot password** replaces it and ends their session. Accepted: [decisions/auth.md](agile/decisions/auth.md#sessions-and-sign-in).
- **Register reveals who has an account.** A `409` for a taken email gives it away in one request, limited to 10 per hour per IP. Login, forgot-password and resend hide it. Accepted, since removing the `409` would change sign-up.
- **A stranger can delay your reset email for an hour** by using up the 5 requests per hour allowed for your address. Accepted, because the limit stops inbox flooding.
- **No per-account limit across IPs.** Each IP gets 5 failed logins per 15 minutes per account, so a botnet can keep guessing one account. No CAPTCHA, lockout or alert. Accepted, so a stranger can't lock the owner out.
- **Only a common-password list is checked.** Character mix and leaked-password databases aren't checked, so a guessable password not on the list passes.
- **Old passwords over 20 characters need a reset.** A password set under the old 8–64 rule that is longer than 20 characters is refused at sign-in. The sign-in form shows the length message; the way out is **Forgot password**, next to the field. A password of 20 characters or fewer but over 72 bytes (19 or 20 emoji) still signs in, yet bcrypt ignores everything after byte 72, so passwords differing only there both work until the owner resets.
- **Two admins deleting their accounts at once** can leave no admin: the last-admin check takes no lock. Accepted as rare.
- **No list of active sessions**, and no way to end one session but not another: log out everywhere ends all of them.
- **Security notices are partial.** The old address hears about an email change and the account address about a password change. Nothing is sent after a password reset, **Log out everywhere**, account deletion, or a sign-in from a new device.
- **Logout keeps the JWT valid** until it expires (7 days). Deliberate: logout is per browser.
- **Test coverage is thin.** Route-level integration tests (`npm run test:integration`) cover `POST /me/password`; account deletion and password change also run against the database. The verify-email and reset-password races and the register `P2002` catch are checked only with a mocked Prisma. The auth dialog and pages have no component tests; the guard rules, the `401` handler and session-ended cache clearing have unit tests.

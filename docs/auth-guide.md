# RemindMe auth guide

How sign-up, sign-in, password reset and email verification work. Custom code on Express + Prisma, no auth library.

Related: [frontend/docs/AUTH.md](../frontend/docs/AUTH.md), [docs/agile/known-issues/backend.md](agile/known-issues/backend.md).

## 1. Basics

- **Session:** a JWT in the httpOnly cookie `remindme_token` (7 days, `SameSite=lax`, `secure` in production). The payload holds the user id, roles, permissions and `ver` (the user's `token_version`).
- **Every protected request** checks the JWT, then loads the user's `is_active` and `token_version`. It fails with `401` if the user is gone, inactive, or `ver` ≠ `token_version`.
- **Roles and permissions** are read from the JWT, not the database. So when an admin changes a user's roles (`PATCH /users/:id`), `token_version` goes up: the user's sessions end, and the next sign-in signs the new roles into the token. Saving the same roles again changes nothing.
- **Passwords:** bcrypt, cost 12.
- **Email tokens** (reset, verify, email change): 32 random bytes as 64 hex chars, sent only in the email. The DB stores their SHA-256. Single use. About 1 in 100 new reset, verification or email-change tokens also deletes every expired token of all three kinds, used or not. Email-change links are valid 24 hours.
- **Verification is required:** registering does not sign you in. The link in the verification email only verifies the address; it never starts a session. After that the user signs in with email and password. Until the link is opened, sign-in answers "Invalid email or password", the same as a wrong password.
- **Only login starts a session.** Neither registering, nor opening the verification link, nor a password reset sets the cookie.

| Where | What |
|---|---|
| `backend/src/modules/auth/auth.service.ts` | All auth logic |
| `backend/src/modules/auth/auth.routes.ts` | Endpoints, cookie |
| `backend/src/modules/auth/account.service.ts` | Display name, change email, change password and delete account (`/auth/me`, `/auth/me/password`, `/auth/confirm-email-change`) |
| `backend/src/modules/auth/auth.rate-limits.ts` | Rate limits per endpoint |
| `backend/src/lib/rate-limit.ts` | Limiter factory, Postgres counter store |
| `backend/src/lib/background.ts` | Work after the response (registration, forgot-password and resend emails) |
| `backend/src/middleware/auth.ts` | Session check |
| `backend/src/lib/mailer.ts`, `modules/auth/emails/` | Mail drivers, email templates |
| `packages/contracts/src/auth.ts` | Request/response schemas |
| `frontend/src/features/auth/` | Dialog, forms, pages, hooks; `utils/session-ended.ts` |
| `frontend/src/features/account/` | Account settings pages (`AccountSettingsFrame` with one section each: Profile and change email, Password & security, Delete account), confirm-email-change page |
| `frontend/src/components/shared/PasswordInput.tsx` | Password field with the show/hide toggle (account panels, Sign in, Create account) |
| `frontend/src/lib/auth.ts` | Route guard rules, `getSafeRedirect` |
| `frontend/src/lib/api-client.ts` | Reports a `401` outside `/auth` as an ended session |

## 2. Frontend routes

| URL | Shows |
|---|---|
| `/?auth=login` / `register` / `forgot` / `check-email` | Home with the auth dialog on that view (one dialog, switching views) |
| `/auth/verify-email?token=…` | Verifies on open; on success goes to Home with the sign-in view open. Open to everyone |
| `/auth/reset-password?token=…` | New-password form. Open to everyone |
| `/auth/confirm-email-change?token=…` | Confirms a new email on open. On success goes to `/account` while the browser still has a session, otherwise to `/?auth=login`. Open to everyone |
| Any app page (`/categories`, `/player`, `/account`, …) | Guests are redirected to `/?auth=login&redirect=<that page>`; signing in opens that page |

`/auth/login` and `/?login=true` are old links that open the sign-in view.

`redirect` is kept only if it is a path on this site: one leading `/`, and no `//`, backslash or whitespace (`getSafeRedirect`). Anything else is dropped and sign-in opens Home, so the param can't send anyone to another site.

The **check-email** view has a Resend form with the email prefilled when it is known: the address just registered, the email typed on the sign-in form (its **Send a new link** link), or the one typed on **Create account** (the **Send a new link** action on its `409` toast). The address travels in the browser's history state, not in the URL, so it survives a reload of the tab. Opened any other way (for example from **Get a new link** on an expired verify page), the email field starts empty.

## 3. Flows

### Sign up, verify, sign in

```mermaid
flowchart TD
    A["Create account form<br/>email + password"] --> B["POST /auth/register"]
    B --> C{"Email taken?"}
    C -->|yes| E["409 'Email is already registered'<br/>toast action: Send a new link"]
    E -->|"Send a new link"| V
    C -->|no| D["Create unverified user<br/>+ verify token (24 h)"]
    D -.->|after the response| M["Email: 'Verify your email'<br/>with the link"]
    D --> V["Dialog: 'Check your email'<br/>no cookie, still a guest"]
    V -->|"tries to sign in"| L["POST /auth/login"]
    L --> X["401 'Invalid email or password'"]
    X -->|"Didn't get the verification email?<br/>Send a new link"| V
    V -->|"Resend link"| RS["POST /auth/resend-verification"]
    RS -.-> M
    M --> O["User opens the link<br/>/auth/verify-email?token=…"]
    O --> P["POST /auth/verify-email"]
    P --> AV{"Account already<br/>verified?"}
    AV -->|yes| AVS["'Email already verified'<br/>nothing changes"]
    AVS --> H
    AV -->|no| Q{"Token unused<br/>and under 24 h?"}
    Q -->|no| R["'Invalid or expired verification token'<br/>Get a new link · Sign in"]
    R -->|"Get a new link"| V
    Q -->|yes| S["Email verified, every link of the user spent<br/>no cookie, still a guest"]
    S --> H["Home, sign-in view open<br/>toast: '… Sign in to continue.'"]
    H --> SI["Email + password<br/>POST /auth/login"]
    SI --> OK["Session cookie set, signed in"]
```

- **Register** creates the user with `email_verified_at = NULL` and one verification token and answers `201` with a message only: no cookie, no user. The dialog switches to **Check your email**.
- **The email goes out after the response** (`runInBackground`, like forgot-password), so a slow mail provider doesn't slow sign-up down. A failed send is only logged and does not fail registration; the user can press **Resend link** on the check-email view.
- **Two sign-ups with one email at the same moment** both pass the "email taken?" lookup; the unique index stops the slower one, which gets the same `409` (Prisma `P2002` is caught in `register`).
- **Opening the link** sends the token once. A valid token sets `email_verified_at`, marks every unused verification token of the user as used and answers `200` with a message only: no cookie, no user. The page then goes to Home with the sign-in view open and the toast "Email verified. Sign in to continue." An account already signed in on that browser stays signed in.
- **The link verifies once.** Opened again (by the user, or after a mail scanner opened it first), or after the account was verified another way (another link, a password reset), any link of the account answers `200` "Email already verified. Sign in to continue." and changes nothing; the page opens the sign-in view the same way. Two requests with one link at the same moment: the first verifies, the second waits for it and gets the same "already verified". A link stops being recognised once the cleanup deletes it after it expires (§1).
- **`400` "Invalid or expired verification token"** is left for an unknown link, a link of a deactivated account, and an expired link of an account that is still unverified. The page offers **Get a new link** and **Sign in**.
- **An unverified user who comes back** (the email got lost, or the link expired) finds **Didn't get the verification email? Send a new link** under the sign-in form, and the same action on the `409` toast of **Create account**. Both open the check-email view with the email prefilled.
- **Signing in** is the usual email + password login. It is the only way to get a session.

**Why the link doesn't sign in.** Anyone can register someone else's email with a password of their own. If the link signed in, the owner who opened it would be using an account whose password a stranger knows, without ever finding out. Now the owner can't get in without the password: they use **Forgot password**, and the reset replaces the stranger's password and ends every session. The same rule means a mail scanner that opens the link only verifies the account, and nobody can switch a victim's browser to their own account by sending them a link.

### Resend link

- `POST /auth/resend-verification` with `{ email }`, open to guests (an unverified account can't sign in, so it can't be a signed-in endpoint).
- It answers the same `200` for every email ("If the email is waiting for verification, a new link has been sent") before looking the email up, like forgot-password. After the response, an active unverified account gets a new token and email; unknown and already verified emails get nothing.
- Older links keep working until they expire or one of them is used.

### Login and logout

- **Login:** `POST /auth/login` → bcrypt check → JWT cookie. Unknown email, wrong password, inactive account and **unverified email** all return `401` "Invalid email or password", and take the same time: an unknown email is checked against a dummy cost-12 hash, so every attempt runs one bcrypt compare.
- **After sign-in** the tab first drops the cached stats and activity of any account that was signed in before (`clearSessionQueries`), then opens the `redirect` page if the URL has one (§2), else Home. A password reset drops them the same way.
- **Logout:** `POST /auth/logout` clears the cookie in this browser only; sessions on other devices stay signed in. This is deliberate, as in most apps.
- **Log out everywhere:** a user menu item (with a confirm dialog) calling `POST /auth/logout-all`. It bumps `token_version`, so every JWT issued so far gets `401` on its next request, on every device, and clears this browser's cookie. Use it when a device is lost or a session may have been copied. A password reset does the same.
- **A session that ends while a tab is open** (expired, **Log out everywhere** or a reset on another device, a role change) is noticed on the tab's next API call. A `401` from any request outside `/auth` (`lib/api-client.ts`) makes the tab a guest, drops the per-user caches, shows "Your session has ended. Sign in again." and opens the sign-in view with `redirect` set to the current page. `/auth` requests are left out because they answer `401` in their normal flow (`/auth/me` for a guest, a wrong password). A burst of failing requests acts once, since the tab is a guest after the first. The failed request's own error toast ("Invalid or expired session") is skipped: the interceptor flags the error `sessionEnded`, and `toastApiError` stays silent for it, so the user sees one message.

### Forgot and reset password

```mermaid
flowchart LR
    A["Forgot password view"] --> B["POST /auth/forgot-password"]
    B --> R["200, same message for every email"]
    B -.->|after the response| C{"Active account?"}
    C -->|no| N["Nothing"]
    C -->|yes| D["Save reset token, 1 hour"] --> M["Send reset email"]
    M -.-> L["User opens link"] --> P["POST /auth/reset-password"]
    P --> V{"Token unused, under 1 h,<br/>account active?"}
    V -->|no| X["400 Invalid or expired reset token"]
    V -->|yes| CL{"Claimed first?"}
    CL -->|"no: a request with the<br/>same link got there first"| X
    CL -->|yes| OK["New password, email verified,<br/>token_version + 1, all reset tokens used"]
    OK --> Z["Every session ends; sign-in view opens"]
```

The reply comes before the email is even looked up, so neither its body nor its timing reveals who has an account. The lookup, token and email run after the response (`lib/background.ts`: Vercel's `waitUntil` keeps the function alive until they finish). A failure there is only logged; the user sees the same message.

**One link sets one password.** The reset claims its token inside the transaction (`updateMany … where used_at IS NULL`), as verify-email does. A second request with the same link at the same moment waits for the first, finds the token used and gets `400`, so only one new password is saved.

**Deactivated accounts** get no reset email, and an older reset link of one is refused: the account couldn't sign in with a new password anyway.

A reset also verifies an unverified email: opening the reset link proves the user reads that inbox. So an account whose verification link was lost can always be recovered through **Forgot password**.

### Profile

- `PATCH /auth/me` with `{ displayName }`, signed in. The name is trimmed and capped at 100 characters; an empty name is saved as no name. The response is the refreshed user, which replaces the cached one, so the header updates at once.
- **Save profile** stays disabled until the name differs from the saved one and is valid.
- The email, password and other sessions are not affected.

### Change email

- **Request:** `POST /auth/me/email-change` with the new address and the current password. The password is checked first; a wrong one is a `422` shown under the field. The address must differ from the current one and must not be registered (`409` for either). A confirmation link then goes to the **new** address. The account keeps its current email until that link is opened.
- **One pending request at a time.** A new request, or **Resend** (`POST /auth/me/email-change/resend`, a fresh link to the same address), spends the older links, so only the newest one works. Resend answers `404` when nothing is pending. **Cancel** (`DELETE /auth/me/email-change`) spends every unused link and answers `200` even when nothing is pending.
- **The pending address** comes back as `pendingEmail` on `GET /auth/me`, so the banner survives a reload. It is the newest unused link that has not expired.
- **Opening the link** (`POST /auth/confirm-email-change`, public) switches the email to the new address, marks it verified, bumps `token_version` (every session on every device ends) and emails a security notice to the **old** address. The link works once. An unknown, used or expired link, or one of a deactivated account, gets `400`. If another account has taken the address in the meantime, the change is rolled back (the link stays unused) and the answer is `409`.
- **The browser that opened the link** keeps its session only when it is signed in as the same user: the route then sets a new cookie with the new `token_version`. A browser signed in as someone else is not affected. Every other session of the user has ended and has to sign in with the new address.
- **Limit:** requests and resends share 5 per hour per account, and every attempt counts, including one with a wrong password (§5).

### Accounts from before verification

Migration `20261204100000_verify_existing_users` marks every account that had no `email_verified_at` as verified. Those accounts were created before verification existed and never got a link; without it their owners could no longer sign in.

## 4. Validation

Shared Zod schemas in `packages/contracts/src/auth.ts`; the forms add a "passwords match" check. The forms copy the password rule from the contract (`newPasswordSchema`), with translation keys as messages, and add the common-password check. The copy has to change with the contract, which is what keeps the form and the API in step.

| Field | Rule |
|---|---|
| Email | Valid address, trimmed, max 100, stored lowercase |
| Password (register, reset, change) | 6–20 characters and at most 72 bytes in UTF-8, entered twice and must match, and not on the common-password list (below) |
| Password (login and every current-password field) | 6–20 characters, the same length rule. A password set under the old 8–64 rule that is longer than 20 characters is refused until its owner resets it through **Forgot password** (§7). The common-password list is not checked here, so an existing common password still signs in |
| Token | Non-empty; pages show "link is missing its token" without one |

**Why 20 characters and 72 bytes.** bcrypt reads only the first 72 bytes of a password and ignores the rest, so two passwords that differ only after byte 72 would both sign in. Zod counts code points, which take 1 to 4 bytes in UTF-8. 20 letters of any alphabet are at most 60 bytes, but 20 emoji are 80, so the schema also rejects anything over 72 bytes ("Password is too long: emoji count as more than one character"). In practice only passwords of 19 or 20 emoji hit that check.

**Common passwords.** A new password (register, reset, change) is refused when the whole password, ignoring case, is on the `passwords-common` list of `@zxcvbn-ts/language-common`. The API refuses it with a `422` on `password` (register, reset) or `newPassword` (change), and the forms check the same list in `features/auth/utils/common-password.ts`, which loads it on first use. Change password checks the current password first, so a wrong one is reported before the list. Login never checks the list.

Invalid bodies return `422` with `errors: [{ field, message }]`; forms show them under each field.

## 5. API and errors

Base `/api/v1/auth`. Errors are `{ message, messageKey, code, errors? }`; unexpected ones are `500 INTERNAL_ERROR`.

| Endpoint | Success | Errors |
|---|---|---|
| `POST /register` | `201` `{ message }`, **no cookie**; the email goes out after the response | `409` email registered, also for the slower of two sign-ups at once · `400` `user` role missing (run `db:seed:base`) · `422` (also a common password, field `password`) · `429` |
| `POST /login` | `200` user + cookie | `401` invalid credentials or email not verified · `422` · `429` |
| `POST /logout` | `200` | — |
| `POST /logout-all` | `200`, every session ends, cookie cleared | `401` |
| `GET /me` | `200` user | `401` no cookie / invalid or revoked session |
| `POST /forgot-password` | `200` (always the same) | `422` · `429` |
| `POST /reset-password` | `200`, email verified too | `400` unknown, used or expired reset token, a deactivated account, or a link another request claimed first · `422` (also a common password, field `password`) |
| `POST /verify-email` | `200` `{ message }`, **no cookie**: "Email verified", or "Email already verified" when the account is | `400` unknown token, a deactivated account, or a used or expired token of an unverified account · `422` |
| `POST /resend-verification` | `200` (always the same) | `422` · `429` |
| `PATCH /me` | `200` user | `401` · `422` (a name over 100 characters) |
| `POST /me/email-change` | `200` `{ message }`; the link goes to the new address | `401` · `409` the current address (`auth.email_unchanged`) or one already registered · `422` wrong password (field `currentPassword`) or invalid address · `429` |
| `POST /me/email-change/resend` | `200` `{ message }` | `401` · `404` nothing pending · `429` |
| `DELETE /me/email-change` | `200` `{ message }`, also when nothing is pending | `401` |
| `POST /me/password` | `200` `{ message }`; every other session of the user ends; this browser gets a new cookie and stays signed in | `401` (also when a parallel change already ended this session; nothing is written) · `422` wrong current password (field `currentPassword`), or a new password equal to it or on the common-password list (field `newPassword`) · `429` |
| `POST /confirm-email-change` | `200` `{ message }`; every other session of the user ends; the same browser keeps its session when it is signed in as that user | `400` unknown, used or expired link, or a deactivated account · `409` the address was taken meanwhile · `422` |

### Rate limits

Going over a limit returns `429 TOO_MANY_REQUESTS` "Too many attempts. Please try again later." with a `Retry-After` header (seconds). The forms show it as a toast. The check runs before validation, so a blocked request never reaches the service.

| Endpoint | Limit | Counted per |
|---|---|---|
| `POST /login` | 5 failed per 15 min | IP + email |
| | 20 failed per 15 min | IP |
| `POST /register` | 10 per hour | IP |
| `POST /forgot-password` | 5 per hour | email |
| | 10 per hour | IP |
| `POST /resend-verification` | 5 per hour | email |
| | 10 per hour | IP |
| `POST /me/email-change` and `/me/email-change/resend` | 5 per hour, both together | signed-in user |
| `POST /me/password` | 5 failed per 15 min (successes don't count) | signed-in user |

- **Login counts failed attempts only.** A correct password doesn't use one up. There is no per-email-only limit, so a stranger can't lock the owner out from another IP. A sign-in attempt on an unverified account counts as failed.
- **Verify-email has no limit:** its tokens are 256-bit random values, so they can't be guessed.
- **Counters live in Postgres** (`rate_limit_buckets`), not in memory: each Vercel function instance has its own memory, so in-memory counts would not add up. Each row is one window: `key` is `<limiter>:<SHA-256 of the client key>` (no raw emails), `hits`, `reset_at`. Expired rows are deleted on about 1 in 100 requests.
- **The IP** is `req.ip` with Express `trust proxy` set to one hop (Vercel's proxy). IPv6 addresses are grouped by /56.
- **Locally**, a test that trips a limit stays blocked until the window ends. Clear the counters with `DELETE FROM rate_limit_buckets;` (for example in `npm run db:studio`).

## 6. Emails

Four templates in `backend/src/modules/auth/emails/`, sharing `layout.ts`:

| Email | Link | Expires |
|---|---|---|
| Verify your email for RemindMe | `APP_URL/auth/verify-email?token=…` (verifies only; the user signs in next) | 24 hours |
| Reset your RemindMe password | `APP_URL/auth/reset-password?token=…` | 1 hour |
| Confirm your new RemindMe email address (sent to the new address) | `APP_URL/auth/confirm-email-change?token=…` | 24 hours |
| Your RemindMe email address was changed (sent to the old address) | `APP_URL/?auth=login` (a sign-in button, no action token) | not applicable |

`MAIL_DRIVER` picks how mail is sent:

| Driver | Use | What happens |
|---|---|---|
| `console` (default) | Quick dev | The email text, link included, is logged to the backend terminal |
| `mailpit` | Local testing | Delivered to the Mailpit inbox at `http://localhost:8025` |
| `resend` | Production | Sent through Resend; needs `RESEND_API_KEY`, `MAIL_FROM`, a public `APP_URL` |

With `NODE_ENV=production` the backend refuses to start unless `MAIL_DRIVER=resend` (`config/env.ts`), because the `console` driver would write raw reset and verification tokens to the server logs.

**Catching emails locally (Mailpit):**

1. `docker compose up -d` in `backend/` (starts Postgres and Mailpit).
2. Set `MAIL_DRIVER=mailpit` in `backend/.env` and restart `npm run dev:backend`.
3. Register or use **Forgot password**, then open `http://localhost:8025` and click the button in the email.

With the `console` driver, copy only the `http://…?token=<64 hex>` part of the logged link, without the `\n` around it.

## 7. Known gaps

From a code review of `feature/65_user_registration` on 2026-12-04, updated as items get fixed. A fixed item is removed and the others keep their numbers, so a number always means the same problem. Paths are from the repo root; line numbers are as of that review.

- **Critical**: none open.
- **Minor**: real, but rare or limited in impact.
- **Gaps**: not built, or trade-offs accepted on purpose that are worth knowing.

### Minor

**M13. Deploy order of `verify_existing_users`.** Migrations are run by hand (`npm run db:migrate:deploy`), and the order against the code deploy matters either way:
- New code first: every existing user is unverified and can't sign in until the migration runs.
- Migration first: anyone who registers on the old code in the meantime ends up unverified and has no link. They can get one from **Didn't get the verification email? Send a new link** under the sign-in form, or recover through **Forgot password**.

Run the migration immediately before the new code goes live.

### Gaps

- **A stranger can still register your email.** If you open the link anyway, the account is verified with the stranger's password, and they can sign in to it while it is still empty. You can't use it without that password, so you go through **Forgot password**, which replaces it and ends their session (§3, "Why the link doesn't sign in"). Accepted.
- **Register reveals who has an account.** `409` for a taken email gives it away in one request, limited to 10 per hour per IP. Login, forgot-password and resend hide it. Accepted.
- **A stranger can block your reset emails for an hour** by using up the 5 requests per hour allowed for your email. Accepted, because the limit stops inbox flooding.
- **Two admins deleting their accounts at the same moment** can leave no admin: the last-admin check takes no lock. Accepted as rare.
- **No per-account limit across IPs.** Each IP gets 5 failed logins per 15 min for each account, so a botnet can keep guessing one account. There is no CAPTCHA, lockout or alert. Accepted, so that a stranger can't lock the owner out.
- **Only a common-password list is checked.** A new password must be 6–20 characters and not on the `passwords-common` list (ignoring case). Nothing checks character mix or leaked-password databases, so a guessable password that is not on the list passes. Generated passwords longer than 20 characters are refused.
- **Old passwords over 20 characters need a reset.** A password set under the old 8–64 rule that is longer than 20 characters is refused at sign-in, and its owner has to use **Forgot password** (§3). The Sign in form does not yet point to the reset. A password of 20 characters or fewer still signs in, but if it is longer than 72 bytes (for example 19 emoji), bcrypt ignores everything after byte 72 until its owner resets it.
- **Account settings are partial.** The display name and change email are on `/account`, change password on `/account/security` and delete account on `/account/delete`. There is no list of active sessions.
- **No security emails.** Nothing is sent after a password reset, **Log out everywhere**, or a sign-in from a new device, so the owner can't spot someone else's action.
- **Logout keeps the JWT valid** until it expires (7 days). Deliberate, see §3.
- **Thin test coverage.** The backend auth tests use a mocked Prisma, so neither the race handling in the database (the verify-email and reset-password claims, the `P2002` catch on register) nor the routes (cookie set and cleared, no cookie from verify-email, limiter order, `429` shape) are tested. The frontend auth pages have no component tests; the redirect check, the `401` handler and the session-ended cache clearing are tested.
- **The `resend` mail driver has never been run** against the real Resend API.

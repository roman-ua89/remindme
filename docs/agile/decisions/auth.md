# Decisions: auth

Choices that still hold, and why. When a decision changes, replace its entry; don't add a second one.

## Sessions and sign-in

- **Hand-written auth:** Auth stays hand-written (bcrypt, a JWT in an httpOnly cookie, roles in the token), not a library such as Better Auth, which would replace the session model and role wiring for little gain at this scope. Google sign-in, if added, is an `accounts` table plus an OAuth callback, with `password_hash` made nullable.
- **Session version:** Every session check compares the JWT's `ver` with `token_version`. A password reset, password change, email change, logout-everywhere or role change bumps it, ending older sessions; roles are not reloaded per request, since the check already reads the version and roles rarely change.
- **Links never sign in:** Registration, the verification link and the reset link set no cookie, because anyone can register someone else's email with their own password, and a link that signed in would leave the owner using an account whose password a stranger knows. The owner uses Forgot password, which replaces the password and ends every session; mail scanners that open links get no session.
- **Login answers:** Login always runs one bcrypt compare, against a fixed dummy cost-12 hash when no account has the email, so response time doesn't show which emails are registered. Unknown, inactive and unverified accounts get the same 401 as a wrong password.
- **Forgot-password timing:** It answers before the lookup, so the reply and its timing don't show whether the account exists; the lookup and email run after the response (`runInBackground`, kept alive by `waitUntil` on Vercel). A fixed minimum response time was rejected: a slow mail provider would still leak, and every request would wait.
- **Register conflict:** Register still answers 409 for a taken email, because removing it would change the sign-up flow.
- **Login limits:** Login counts failed attempts per IP and per IP + email, never per email alone, so a stranger can't lock an owner out.
- **Rate-limit store:** Counters live in Postgres, not in memory, because each Vercel function has its own; keys are SHA-256 hashes, never raw emails.

## Passwords

- **New passwords:** A password being set is 6-20 characters and at most 72 UTF-8 bytes, enforced by the API from `newPasswordSchema` in `packages/contracts/src/auth.ts`. bcrypt reads only 72 bytes, so the byte check covers emoji (one character, up to 4 bytes); length is the only composition rule.
- **Current password:** Login and the current-password fields use only the 6-20 length, since they match the stored hash, and a byte or common-password check there could lock out an existing account.
- **Common passwords:** A new password is refused when its whole lowercased form is on the `passwords-common` list of `@zxcvbn-ts/language-common`, in the API and in the forms, which load the list on first use because it is large. Login never checks it, so an existing common password still signs in; contracts stay zod-only, so only the message key is shared.
- **Strength meter:** The account meter is a local heuristic, not zxcvbn, and never blocks a submit; there is no password-changed date, so no "Last changed" line.
- **Reset page input:** It stays a plain input, not the shared `PasswordInput`.

## Email links and mail

- **Verification:** An account can't sign in until its email is verified; registration only creates the account and sends the link. Opening the link verifies the email and spends the user's other unused links; accounts that predate verification are marked verified, so their owners can still sign in.
- **Already verified:** A link for an already verified account answers 200 "Email already verified. Sign in to continue." whether used, expired or unused, and racing requests on one link get the same answer. The link gives no session, so saying so reveals nothing; a 400 would send users whose link a mail scanner had opened to "Get a new link", which sends nothing to a verified account.
- **Resend:** `POST /auth/resend-verification` takes only `{ email }` and answers the same for every email, before the lookup, so neither the reply nor its timing shows whether the account exists. A link goes only to an active, unverified account.
- **Reset verifies:** A password reset also verifies the email, so an account whose verification link was lost can still be recovered.
- **Token cleanup:** About 1 in 100 new email tokens also deletes expired ones, in the same background task, because the app has no scheduler. Used tokens stay until they expire, so a used link can still answer "already verified" for 24 hours.
- **Email change:** The address changes only when the link sent to the new address is opened. One request is pending per user for 24 hours, and a new request or resend stops the older link.
- **Email change sessions:** Confirming bumps `token_version`, ending every session except the opening browser's, if it is signed in as that user. The old address gets a notice, so its owner hears about the change.
- **Mail driver:** Mail goes through `lib/mailer.ts`: `console` (the dev default, so the API runs without Docker), `mailpit` (the local inbox's HTTP API) or `resend` (its HTTP API via `fetch`). No mail SDK or SMTP library is added; links point at `APP_URL`, and auth emails go out in the account's language.

## Account settings

- **Endpoints:** Profile and email-change endpoints live under `/auth/me`, not `/users/me`, because the `/users` router requires `users:manage`.
- **Limits:** Requesting and resending an email change share 5 per account per hour, so a request can't replay to send more mail. Account deletion and password change each allow 5 failed attempts per account per 15 minutes; successes don't count, since they end the account or change the password.
- **Wrong current password:** It is a 422 field error on `currentPassword`, shown under the field, not as a toast. Change password checks it before the common-password list, so a wrong one is reported first.
- **Change password:** It ends the other sessions and re-issues this browser's cookie, so this browser stays signed in. It also spends unused reset links, so an older link can't undo the change, and emails a notice.
- **Forgot it link:** "Forgot it? Reset by email" calls the guest forgot-password endpoint, and the user stays signed in until that link is used, since the Forgot password dialog is for guests only.
- **Delete account:** It needs the current password and the account email typed out. The last active admin can't delete themselves, so the app always keeps someone with `users:manage`.
- **Delete transaction:** Deletes run as one batch transaction, so Prisma's 5 s interactive timeout can't cut off a large library's cascades. Stored image files go after the commit, and a failed removal is only logged.
- **No Verified chip:** Only verified accounts can sign in, so the account settings show no "Verified" chip.

## The app and messages

- **Current user:** `getCurrentUser` returns `null` for a guest (a 401 from `/auth/me`), cached like any result, so hover preloads don't refetch it.
- **Session ended:** A 401 from outside `/auth`, or from a signed-in `/auth` call (`PATCH /auth/me`, `PATCH /auth/me/settings`, `/auth/me/email-change*`, `/auth/me/password`), means the session ended elsewhere: the tab becomes a guest and opens sign-in at the current page. `GET /auth/me` and guest `/auth/*` calls are excluded, since 401 is their normal answer.
- **One message:** The API client flags such an error `sessionEnded`, and `toastApiError` skips it, so a failed save shows only the session message.
- **Client boundary:** `lib/api-client.ts` imports no feature code; `main.tsx` passes the handler in with `setSessionEndedHandler`.
- **Redirect:** After sign-in the user returns to the page a guard turned them away from (the `redirect` search param). Only a same-site path is accepted (`getSafeRedirect`), checked when read and again in `useLogin`, since a full URL in `navigate` would load another site.
- **Auth dialog:** Sign in, create account, forgot password and check-email are views of one Home dialog (`?auth=`), so the flow never leaves the page. The three email-link pages, the only pages under `/auth`, open signed in or not, because email links reach them.

# Account deletion — code review

Scope: the uncommitted "Delete account" change on `dev` (2026-12-05): `DELETE /api/v1/auth/me`, `deleteAccount()` in
`backend/src/modules/auth/account.service.ts`, `deleteAccountUserLimiter`, contracts, `DeleteAccountCard` and
`useDeleteAccount` on the frontend.

Checks run: `account.service.test.ts` (24 passed), `account.service.integration.test.ts` against the local database (passed), `frontend/src/features/account` tests (13 passed), backend `tsc` and
frontend `tsc --noEmit` clean.

## Data coverage — verified

Every table that holds user data was checked against the migrations (the real `ON DELETE` actions, not just the Prisma
schema):

| Table | How it goes | OK |
|-------|-------------|----|
| `topics` | explicit `deleteMany` (FK to `categories` is `RESTRICT`, so must go first) | ✅ |
| `entities` → `entity_blocks` → `list_block_rows` | `CASCADE` from `topics` | ✅ |
| `categories` | explicit `deleteMany` (also `CASCADE` from `users`) | ✅ |
| `users` | explicit `delete` | ✅ |
| `user_roles`, `password_reset_tokens`, `email_verification_tokens`, `email_change_tokens` | `CASCADE` from `users` | ✅ |
| `user_daily_activity` | `CASCADE` from `users` | ✅ |
| `rate_limit_buckets` | keyed by a hash, not linked; expire on their own | ✅ (acceptable) |
| Other sessions | `auth` middleware loads the user row on every request → 401 once it is gone | ✅ |

The DB side is complete: no user-owned row survives the transaction.

## Looks good

- Checks run before any write: active user → password → typed email → last admin; field errors map to the right inputs.
- `skipSuccessfulRequests` on the limiter is right (success deletes the account), and validation failures still count.
- Cookie cleared on the response; other sessions die via the row lookup in `auth`.
- Email compare is case-insensitive on both sides and emails are stored lowercased at registration.
- Destructive action uses `AlertDialog` with `variant="destructive"`, form uses RHF + `zodResolver` with errors shown
  under each field; the dialog can't be closed while the request is pending.
- The deletes run as a batch `$transaction`, so a large library is not cut off by the interactive-transaction timeout.
- `clearSessionQueries` drops every cached query except the (now guest) current user, so nothing of the deleted account
  stays in the tab — the same holds for logout and login.
- A request racing the delete (e.g. Player Done/Skip) gets 404/409 instead of 500: `errorHandler` maps Prisma
  `P2025` (row gone) and `P2003` (referenced row gone).
- `account.service.integration.test.ts` (`npm run test:integration`, also in CI's `migrations` job) runs the delete
  against a real database: every table above is empty for the deleted user, and a second user's data is untouched.
- Docs (`DATA-FLOWS.md`, OpenAPI summary) match the implementation.

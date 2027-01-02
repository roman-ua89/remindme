# Known issues: backend

Traps that the code you are changing doesn't show. Bugs go to the backlog. When an entry stops being true, delete it. For auth, read `docs/auth-guide.md` too.

- **Two database URLs:** `prisma migrate` uses `DIRECT_URL`; the app and the seeds use `DATABASE_URL`. To work on a temporary database, override both: with only `DATABASE_URL` changed, `migrate deploy` still runs on the database in `backend/.env`.
- **Prisma loads `backend/.env`:** importing `@prisma/client` fills in any variable missing from the shell, `DATABASE_URL` included. A script for another database must read `DATABASE_URL` before it loads Prisma and pass it as `datasourceUrl`, as `prisma/create-admin.ts` does.
- **`editedAt`:** the Constructor form resets only when it changes. An endpoint that changes a card's title or blocks must bump it; a toggle must not. Otherwise the form misses server changes or wipes unsaved edits.
- **How it works page:** it repeats the pack order (`lib/player-order.ts`) and the day-by-day states (`lib/memory-state.ts`) as hand-written text in `howItWorks.json` and its pictures. Update them when those rules change. The README's tree pictures repeat `LEVEL_DROPS` the same way.
- **Login blocked while testing:** 5 failed logins in 15 minutes trip the rate limit. Clear it with `DELETE FROM rate_limit_buckets;`.
- **Emails sent after the response:** a failed reset or verification email only reaches the logs; the user sees the usual success message.

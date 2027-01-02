# RemindMe backend architecture

How a request moves through the backend, how the server starts, and the rules a change can break without the code showing them. Other docs own the neighbouring topics, so they are linked, not repeated: sessions and login in [docs/auth.md](../../docs/auth.md), the tables and what each operation writes in [DATA.md](./DATA.md), decisions in [decisions/backend.md](../../docs/agile/decisions/backend.md), open traps in [known-issues/backend.md](../../docs/agile/known-issues/backend.md). Commands and workflow are in [CLAUDE.md](../../CLAUDE.md).

## 1. Shape

- One Express 5 app in `backend/src`, split into domain modules under `modules/<domain>/`. A module has a thin `*.routes.ts` (HTTP only) and a `*.service.ts` (ownership, transactions, Prisma, DTO mapping).
- Steps that many routes share live in `middleware/`; shared helpers live in `lib/`. Prisma is the only way to reach the database.
- Services return DTOs from `@remindme/contracts`, built by `toXxxDto` helpers. A Prisma row never reaches a response.
- The API is described by hand in `backend/src/openapi/spec.ts` (Swagger UI at `/api/docs` in development). Update it when an API shape changes.

## 2. Startup

`createApp()` in `src/app.ts` runs in this order:

1. `await storage.ensureReady()`. For the local driver this creates `UPLOAD_DIR`; for Vercel Blob it does nothing.
2. `trust proxy 1`. Vercel adds one proxy hop, so `req.ip` is the client. The auth rate limits key on it.
3. Global middleware: `pino-http`, `cors()` only when `CORS_ORIGIN` is set, `express.json({ limit: '2mb' })`, `cookieParser()`.
4. The module routers under `/api/v1`, then `errorHandler`, which must be last.

`src/config/env.ts` validates `process.env` with Zod when it loads. On failure it prints the field errors and exits with code 1, so a bad deploy fails at boot, not on the first request. It also requires `BLOB_READ_WRITE_TOKEN` with `STORAGE_DRIVER=vercel-blob`, and `MAIL_DRIVER=resend` in production.

There are two entry points:

- `src/server.ts` calls `listen()`. It is for local development only (`npm run dev:backend`; `npm start` runs `dist/server.js`).
- On Vercel, `vercel.json` points at `src/app.ts`. Its default export keeps one app per function instance. A failed `createApp()` clears the cached promise, so the next request retries.

## 3. A request, step by step

For a protected route the chain is:

1. **Global middleware** (`app.ts`), see section 2.
2. **Router level**: `router.use(auth, requirePermission('content:manage_own'))`. `auth` reads the session cookie and sets `req.user` (`id`, `roles`, `permissions`). Permissions come from the token.
3. **Route level**: `validate({ params, query, body })` with contract schemas. On success it replaces `req.params`, `req.query` and `req.body` with the parsed values. Failures from all three are collected into one 422.
4. **Handler**: calls one service function with `req.user!` and the parsed input, then sends the status and `res.json(...)`. It wraps this in `try` and calls `next(error)` in `catch`.
5. **Errors** go to `errorHandler`, see section 6.

Order rules:

- Public routes (login, register, password reset, verify email, `POST /feedback`) have no `auth`. `POST /feedback` and `POST /auth/confirm-email-change` use `optionalAuth`, which ignores an invalid session instead of returning 401.
- Rate limiters run before `validate()`, so their keys read the raw body (`bodyEmailKey`). The feedback limiter runs before `optionalAuth`, so a blocked request costs no session lookup.
- `app.ts` mounts `/admin/feedback` before `/admin`, so that router's `auth` runs once.
- `/admin`, `/users` and the admin half of feedback need `users:manage`. The rest of the content tree needs `content:manage_own`.

Nesting: categories, topics and cards are nested in the URL (`/categories/:categoryId/topics/:topicId/entities/...`). The topic and card routers are created with `Router({ mergeParams: true })`. A new nested router without it sees `categoryId` and `topicId` as `undefined`. The flat `/entities` router holds the first-card endpoints (`GET` and `POST /entities/first`; the POST can also create a category and a topic) and `GET /entities/:entityId`. Declare `/first` before `/:entityId`, or "first" is read as an id.

## 4. Routes vs services

**Routes** are thin. They read `req`, call a service, set the status, send JSON and pass errors to `next`. They do not import Prisma or hold business rules.

**Services** take plain data (`AuthUser` and the parsed input), never `req` or `res`. They:

- check ownership with `lib/ownership.ts`. A missing row is a 404; another user's row is a 403 unless the user has `content:manage_any`. Nested rows are checked through their parents, so a card's owner is the user of its topic's category, and the ids must match the nesting (a topic from another category is a 404);
- run a `prisma.$transaction` when more than one table changes (section 8);
- map rows to DTOs with `toXxxDto` and throw `AppError` subclasses for expected failures.

## 5. Import boundaries

- Routes import their own service, `middleware/`, `lib/` and contracts.
- Services import `lib/` (Prisma, errors, ownership, daily activity, helpers) and contracts.
- Modules do not import each other's services. Two exceptions exist in the code today: `entities.service` imports `deleteMediaAssetsIfUnreferenced` from `media.service`, and `player.service` imports `loadEntitiesWithCategory` from `entities.service`. Move a shared helper into `lib/` before adding a third.

## 6. Validation and errors

`req.query` is read-only in Express 5. `validate()` replaces it with a data property, so handlers read the parsed query from `req.query` and never assign to it.

Helpers in `lib/errors.ts`:

| Helper | Status | Used for |
|---|---|---|
| `validationError` | 422 | Zod and field errors, one entry per field, e.g. more than 20 blocks |
| `unauthorized` | 401 | No cookie, or an invalid session |
| `forbidden` | 403 | Missing permission, or another user's row |
| `notFound` | 404 | Missing row or file |
| `badRequest` | 400 | Other client mistakes, e.g. duplicate block positions |
| `conflict` | 409 | Business rules: a category that still has topics, a topic that still has cards, the last admin, an email already taken |
| `tooManyRequests` | 429 | Rate limiter (`lib/rate-limit.ts`) |

`errorHandler` (`middleware/error-handler.ts`):

- An `AppError` becomes `{ message, code, errors?, messageKey? }` with its status. Keyed errors (`keyedError`, `keyedFieldError`) carry a `messageKey` that the frontend translates; `message` is the English text.
- Prisma `P2025` (the row was deleted by a concurrent request) becomes a 404. `P2003` (a referenced row was deleted meanwhile, e.g. a Player Done racing an account deletion) becomes a 409.
- Anything else is logged with `console.error` and sent as a 500 `INTERNAL_ERROR` with a generic message.

Express 5 passes a rejected promise to `errorHandler` by itself, but these routes catch and call `next(error)` explicitly. A route that catches and does nothing leaves the request open; it does not return a 500.

## 7. Authorization

Three separate checks:

1. **Session** (`middleware/auth.ts`): checks the cookie, the user row and the session version. The rules, and what ends a session, are in [docs/auth.md](../../docs/auth.md) section 1.
2. **Permission** (`requirePermission`): the token's permission list includes one of the names. No `req.user` gives a 403.
3. **Ownership** (`lib/ownership.ts`): the row belongs to `req.user.id`, or the user has `content:manage_any`.

A 403 means the permission name is missing from the token, or the row belongs to someone else.

## 8. Transactions and complex writes

[DATA.md](./DATA.md) lists the tables each operation writes. Its sections 4 and 5 cover the races and the answer rules. This section covers only the code structure.

- Writes that must stand or fall together run in `prisma.$transaction`. The Tx column in [DATA.md section 3](./DATA.md#3-write-operations) says which. Card create and first card share `insertEntity` in `entities.service.ts`.
- Done and Skip are `reviseEntity` and `skipEntity`. Their claim on `last_revised_on` is in [DATA.md section 5](./DATA.md#5-card-answers-done-and-skip).
- Card delete is not in a transaction. Its media cleanup runs after the delete (section 9).
- Account delete (`deleteAccount` in `auth/account.service.ts`) uses a batch `$transaction([...])`, not an interactive one. A large library's cascades can run past the 5-second limit of an interactive transaction.
- The Player batch (`POST /player/batch`) is a read. `getPlayerBatch` clamps the limit to 1 to 10. The pack order is in [PLAYER.md section 8](../../frontend/docs/PLAYER.md#8-card-states).

## 9. Media storage

- **Upload** (`POST /media/upload`): multer keeps the file in memory (`media.routes.ts`). Then the driver stores the bytes and `media.service` inserts the `media_assets` row. The accepted types, the size limit and what a failure leaves behind are in [DATA.md section 3.4](./DATA.md#34-player-activity-media-feedback-and-seed).
- **Driver** (`lib/storage.ts`, chosen by `STORAGE_DRIVER`): `local` (the default) writes `UPLOAD_DIR/<key>`. `vercel-blob` stores the public blob URL that `put` returns as the `storageKey`.
- **URL** (`lib/media-url.ts`): a key that starts with `http://` or `https://` is returned unchanged; any other key becomes `/api/v1/media/files/<key>`. Block responses and upload responses both carry this URL.
- **Serving** (`GET /media/files/:storageKey`): it sits behind the media router's `auth`, so a same-origin `<img>` needs the session cookie. Local keys are sent with `sendFile`; blob keys redirect to the blob URL.
- **Deletion**: `deleteMediaAssetsIfUnreferenced` (`media/media.service.ts`) is the cleanup after a card delete. Account delete removes the user's files after its commit. Which files stay behind is in [DATA.md section 3.3](./DATA.md#33-cards) and [section 3.1](./DATA.md#31-auth-and-account).

## 10. Debugging: follow the request down

1. **Wrong URL**: check the mount path in `app.ts` and the param names (`:categoryId`, `:topicId`).
2. **401**: no cookie, or an expired one; a stale `ver`; an inactive account. See section 7 and [docs/auth.md](../../docs/auth.md).
3. **403**: the token lacks the permission name, or the row belongs to another user. Compare the user's roles with the route's `requirePermission`, then `lib/ownership.ts`.
4. **404**: the id is wrong or the row is gone, the nested ids do not match (a topic under another category), or a concurrent delete ran (P2025).
5. **409**: a business rule (child rows still exist), or a P2003 race.
6. **422**: the body, params or query failed the contract schema. Compare the schema with what the frontend sends.
7. **429**: a rate limiter. Its counters are rows in the Postgres table `rate_limit_buckets`.
8. **500**: an exception that is not an `AppError`. The server log has the stack (`console.error`). A common cause is a Prisma error other than P2025 and P2003.

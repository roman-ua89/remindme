# RemindMe Backend Architecture

A beginner-friendly guide to how the RemindMe backend is structured, how requests flow through it, and how modules interact with each other and the outside world.

**Audience:** developers new to building backends who want to understand *what happens when* and *where code belongs*.

**Related docs:**
- [README](../README.md) — setup, env vars, npm scripts
- [DATA-FLOWS.md](./DATA-FLOWS.md) — which DB columns change per API operation
- [frontend/docs/ARCHITECTURE.md](../../frontend/docs/ARCHITECTURE.md) — frontend mirror of this pattern
- [frontend/docs/DATABASE.md](../../frontend/docs/DATABASE.md) — database schema details
- [frontend/docs/PLAYER.md](../../frontend/docs/PLAYER.md) — Player pack session, `POST /player/batch` and `POST /player/opened`

---

## 1. Big picture

RemindMe uses a **layered modular monolith**: one deployable Node.js app (`backend/`) split into domain **modules** (auth, categories, topics, …). Each module has two files:

| File | Role |
|------|------|
| `*.routes.ts` | HTTP layer — receives requests, runs middleware, calls the service, sends JSON |
| `*.service.ts` | Business logic — validates ownership, talks to the database, maps rows to API types |

There is no separate `controllers/` or `models/` folder. Database access goes through **Prisma**; API shapes are defined in **`@remindme/contracts`** (shared with the frontend).

```mermaid
flowchart TB
    subgraph outside [Outside the backend]
        Browser["React SPA<br/>(frontend)"]
        PG[(PostgreSQL)]
        Disk["Media storage<br/>(local uploads/ or Vercel Blob)"]
    end

    subgraph monorepo [Monorepo]
        Contracts["@remindme/contracts<br/>Zod schemas + DTO types"]
    end

    subgraph backend [backend/src]
        Server["server.ts"]
        App["app.ts"]
        MW["middleware/"]
        Modules["modules/<domain>/"]
        Lib["lib/"]
        Config["config/"]
        PrismaSchema["prisma/schema.prisma"]
    end

    Browser -->|"HTTP + cookies"| App
    Contracts --> Modules
    Contracts --> MW
    Server --> App
    App --> MW
    App --> Modules
    Modules --> Lib
    Lib --> PG
    Modules --> Disk
    Lib --> PrismaSchema
```

**One sentence summary:** HTTP request → validate input → authenticate → authorize → service does work → Prisma reads/writes DB → map to contract DTO → JSON response (or structured error).

---

## 2. Startup: how the server boots

```mermaid
sequenceDiagram
    participant Node as node server.ts for local dev
    participant App as createApp()
    participant Storage as lib/storage.ts
    participant Express as Express app
    participant Routes as module routers

    Node->>App: createApp()
    App->>Storage: storage.ensureReady()
    App->>Express: logging, cors (if CORS_ORIGIN), json, cookies
    App->>Routes: mount /api/v1/auth, /categories, …
    App->>Express: register errorHandler (last)
    Node->>Express: listen(PORT)
```

| File | Responsibility |
|------|----------------|
| [`server.ts`](../src/server.ts) | Local dev entry point (`npm run dev`, `npm start`) — creates the app and calls `listen()`; not used on Vercel |
| [`app.ts`](../src/app.ts) | Wires global middleware, mounts all route modules under `/api/v1`, attaches error handler; default export is the Vercel function handler |
| [`config/env.ts`](../src/config/env.ts) | Validates `process.env` with Zod at startup (fails fast if misconfigured) |

Route mounting in `app.ts` defines the **URL tree**:

```
/api/v1/auth/*
/api/v1/categories/*
/api/v1/categories/:categoryId/topics/*
/api/v1/categories/:categoryId/topics/:topicId/entities/*
/api/v1/entities/*
/api/v1/media/*
/api/v1/users/*
```

Nested paths (`topics` under `categories`, `entities` under `topics`) mirror the **content hierarchy** in the database. The flat `/entities` paths are the exceptions: `/entities/:entityId` for a card by id, and `GET` and `POST /entities/first` for the first card. `POST /entities/first` can create a category and a topic as well ([DATA-FLOWS.md §3.4](DATA-FLOWS.md)).

---

## 3. Layers and what each folder does

Think of the backend as four horizontal layers. Data flows **down** on the way in and **up** on the way out.

```mermaid
flowchart TB
    subgraph L1 [Layer 1 — HTTP entry]
        Routes["modules/*.routes.ts"]
    end

    subgraph L2 [Layer 2 — Cross-cutting]
        Validate["validate()"]
        Auth["auth / optionalAuth"]
        Perm["requirePermission()"]
        ErrHandler["errorHandler"]
    end

    subgraph L3 [Layer 3 — Domain logic]
        Services["modules/*.service.ts"]
        Ownership["lib/ownership.ts"]
    end

    subgraph L4 [Layer 4 — Infrastructure]
        Prisma["lib/prisma.ts"]
        Errors["lib/errors.ts"]
        JWT["lib/jwt.ts"]
        Env["config/env.ts"]
    end

    subgraph L5 [Layer 5 — Persistence]
        DB[(PostgreSQL)]
        Files["media files<br/>(uploads/ or Vercel Blob)"]
    end

    Routes --> Validate
    Routes --> Auth
    Routes --> Perm
    Routes --> Services
    Services --> Ownership
    Services --> Prisma
    Services --> Errors
    Services --> Files
    Prisma --> DB
    Routes -.->|errors via next(err)| ErrHandler
    Services -.->|throw AppError| ErrHandler
```

### Folder reference

| Folder | What lives here | What must NOT live here |
|--------|-----------------|-------------------------|
| `modules/<domain>/` | Routes + services for one business area | Raw SQL, env parsing, global middleware |
| `middleware/` | Reusable request pipeline steps (auth, validation, permissions) | Domain-specific rules (e.g. “can delete category with topics”) |
| `lib/` | Shared infrastructure used by many modules | HTTP `req`/`res` handling |
| `config/` | Environment validation only | API request/response schemas |
| `prisma/` | Schema, migrations, seed | HTTP or Express code |
| `openapi/` | Swagger spec for dev docs | Runtime logic |

---

## 4. A single request: step by step

Example: **create a category** — `POST /api/v1/categories` with JSON body `{ "name": "Math" }`.

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Express as Express
    participant AuthMW as auth middleware
    participant PermMW as requirePermission
    participant Val as validate()
    participant Route as categories.routes
    participant Svc as categories.service
    participant Prisma as prisma
    participant DB as PostgreSQL
    participant Err as errorHandler

    FE->>Express: POST /api/v1/categories<br/>Cookie: remindme_token=…<br/>Body: { name }
    Express->>AuthMW: router.use(auth) — all category routes
    AuthMW->>AuthMW: read cookie, verify JWT
    AuthMW->>Express: req.user = { id, roles, permissions }
    Express->>PermMW: requirePermission('content:manage_own')
    PermMW->>Express: OK (permission in JWT)
    Express->>Val: validate({ body: createCategorySchema })
    Val->>Val: Zod safeParse(req.body)
    Val->>Route: req.body = parsed DTO
    Route->>Svc: createCategory(req.user, req.body)
    Svc->>Prisma: category.create({ userId, name, position })
    Prisma->>DB: INSERT …
    DB-->>Prisma: row
    Prisma-->>Svc: Prisma model
    Svc->>Svc: toCategoryDto(row)
    Svc-->>Route: Category (contract type)
    Route-->>FE: 201 JSON { id, name, topicCount }
```

If anything fails, the route calls `next(error)` and Express jumps to `errorHandler`, which sends a consistent JSON error shape.

### Middleware order matters

On a protected route, the typical chain is:

1. **Global** (in `app.ts`): request logging (`pino-http`) → CORS (only when `CORS_ORIGIN` is set) → `express.json()` → `cookieParser()`
2. **Router-level** (in `*.routes.ts`): `auth` → `requirePermission(...)`
3. **Per-route**: `validate({ body, params, query })`
4. **Handler**: call service → `res.json(...)`

Public routes (e.g. `POST /auth/login`) skip `auth` and `requirePermission`.

`app.ts` mounts `/admin/feedback` ahead of the `/admin` router, so the feedback admin router's `auth` runs once for those paths. The public `POST /feedback` runs its rate limiter before `optionalAuth`, so a blocked request costs no session lookup.

---

## 5. Modules: domains and how they relate

Each module maps to a frontend feature and a contracts file. Modules do **not** import each other's services directly (with one small exception noted below).

```mermaid
flowchart LR
    subgraph modules [Domain modules]
        Auth["auth"]
        Cat["categories"]
        Top["topics"]
        Ent["entities"]
        Med["media"]
        Usr["users"]
    end

    subgraph shared [Shared code]
        Own["lib/ownership"]
        Contracts["@remindme/contracts"]
    end

    Auth --> Contracts
    Cat --> Own
    Cat --> Contracts
    Top --> Own
    Top --> Contracts
    Ent --> Own
    Ent --> Contracts
    Med --> Contracts
    Usr --> Contracts

    Cat -.->|URL nesting| Top
    Top -.->|URL nesting| Ent
    Med -.->|image blocks reference mediaAssetId| Ent
```

| Frontend feature | Backend module | Contracts | Base path |
|------------------|----------------|-----------|-----------|
| `features/auth/` | `modules/auth/` | `packages/contracts/src/auth.ts` | `/api/v1/auth` |
| `features/categories/` | `modules/categories/` | `categories.ts` | `/api/v1/categories` |
| `features/topics/` | `modules/topics/` | `topics.ts` | `…/categories/:categoryId/topics` |
| `features/entities/` | `modules/entities/` | `entities.ts` | `…/topics/:topicId/entities`; first card: `/api/v1/entities/first` (GET, POST), called by the frontend page `/cards/new` |
| `features/media/` | `modules/media/` | `media.ts` | `/api/v1/media` |
| `features/player/` | `modules/player/` + `modules/entities/` | `player.ts`, `entities.ts` | `/api/v1/player/batch`, `/api/v1/player/opened`, `…/entities/:entityId/revise` |
| `features/activity/` (Home chart) | `modules/activity/` (read) + `modules/entities/` (write via `lib/daily-activity.ts`) | `activity.ts` | `/api/v1/activity/daily` |
| `features/stats/` (Home "Your library") | `modules/stats/` (live COUNTs: `categoriesCount`, `topicsCount`, `entitiesCount`; `memory`, the included cards per memory state from one `groupBy`, with `includedEntitiesCount` as their sum; plus the two onboarding flags read from the user row) | `stats.ts` | `/api/v1/stats/library` |
| Admin users | `modules/users/` | `users.ts` | `/api/v1/users` |
| `features/admin/` (Administration › Overview) | `modules/admin/` (COUNTs + 30-day series) | `admin.ts` | `/api/v1/admin/overview` |
| `features/feedback/` (Send feedback page) | `modules/feedback/` | `feedback.ts` | `/api/v1/feedback` |
| `features/admin/` (Administration › Feedback) | `modules/feedback/` (admin routes) | `feedback.ts` | `/api/v1/admin/feedback` |

### Content hierarchy (database + URLs)

```mermaid
erDiagram
    User ||--o{ Category : owns
    Category ||--o{ Topic : contains
    Topic ||--o{ Entity : contains
    Entity ||--o{ EntityBlock : has
    EntityBlock ||--o{ ListBlockRow : "if list type"
    EntityBlock }o--o| MediaAsset : "if image type"
    User ||--o{ MediaAsset : uploads
    User ||--o{ UserDailyActivity : "one row per local day"

    User {
        uuid id
        string email
        string passwordHash
    }
    Category {
        uuid id
        uuid userId
        string name
        int position
    }
    Topic {
        uuid id
        uuid categoryId
        string name
    }
    Entity {
        uuid id
        uuid topicId
        string title
        int revisedCount
        date recalledSince
        date lastRevisedOn
        enum memoryState
        date nextOn
    }
    EntityBlock {
        uuid id
        enum blockType
        json contentJson
    }
    MediaAsset {
        uuid id
        string storageKey
        string mimeType
    }
    UserDailyActivity {
        uuid userId
        date activityDate
        int recalledCount
    }
```

**Dependency order** (why auth was built first): everything except `auth` needs `req.user`. Content modules depend on the hierarchy: categories → topics → cards.

---

## 6. Routes vs services: the split

### Routes are thin

Routes know about HTTP (`req`, `res`, `next`, status codes, cookies). They should fit on one screen.

```typescript
// Pattern used everywhere in *.routes.ts
router.post('/', validate({ body: createCategorySchema }), async (req, res, next) => {
  try {
    const category = await categoriesService.createCategory(req.user!, req.body)
    res.status(201).json(category)
  } catch (error) {
    next(error)  // hand off to errorHandler
  }
})
```

### Services own business rules

Services receive **plain data** (`AuthUser`, contract input types) — not Express objects. They:

- Enforce ownership (via `lib/ownership.ts`)
- Run **transactions** when multiple tables must update together
- Map Prisma rows → contract DTOs (never return raw `@prisma/client` types to the client)
- `throw` `AppError` subclasses for expected failures

```typescript
// Pattern in *.service.ts
export async function createCategory(user: AuthUser, input: CreateCategoryInput): Promise<Category> {
  const category = await prisma.category.create({
    data: { userId: user.id, name: input.name, position },
  })
  return toCategoryDto(category, 0)
}
```

---

## 7. Shared packages and import rules

### `@remindme/contracts`

Lives in `packages/contracts/`. Contains **Zod schemas** (runtime validation) and **TypeScript types** (compile-time). Both frontend and backend import it.

```mermaid
flowchart LR
    Contracts["@remindme/contracts"]
    FE["frontend"]
    BE_Routes["backend routes"]
    BE_Svc["backend services"]
    MW["validate middleware"]

    Contracts --> FE
    Contracts --> BE_Routes
    Contracts --> BE_Svc
    Contracts --> MW
```

**Rule:** contracts import only `zod` — no Express, Prisma, or React. That keeps the package portable.

### Import boundaries (keep these strict)

```mermaid
flowchart LR
    Routes --> Services
    Routes --> Middleware
    Routes --> Contracts
    Services --> Contracts
    Services --> PrismaLib["lib/prisma"]
    Services --> Errors["lib/errors"]
    Services --> Ownership["lib/ownership"]
    Middleware --> Contracts
    PrismaLib --> PrismaSchema["prisma/schema"]
```

| Allowed | Forbidden |
|---------|-----------|
| `modules/*` → `lib/`, `middleware/`, `@remindme/contracts` | `modules/A` → `modules/B/*.service` (cross-module) |
| Services → `prisma`, `errors`, `ownership` | Exposing Prisma types in HTTP responses |
| Routes → their own `*.service` | Business logic inside routes |

**Known exception:** `media.service.ts` imports `mediaUrl` from `entities.service.ts` to build consistent image URLs. Prefer moving shared helpers to `lib/` if this grows.

---

## 8. Authentication and authorization

### Auth flow (login)

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Route as auth.routes
    participant Svc as auth.service
    participant DB as PostgreSQL
    participant JWT as lib/jwt

    FE->>Route: POST /auth/login { email, password }
    Route->>Svc: login(body)
    Svc->>DB: find user, bcrypt.compare
    Svc->>DB: load roles + permissions
    Svc->>JWT: signToken({ sub, roles, permissions, ver })
    Svc-->>Route: { user, token }
    Route->>FE: Set-Cookie: remindme_token (httpOnly)<br/>JSON user profile
```

| Piece | File | Role |
|-------|------|------|
| Cookie name | `lib/jwt.ts` | `remindme_token` |
| Sign / verify | `lib/jwt.ts` | `signToken`, `verifyToken` |
| Read cookie → `req.user` | `middleware/auth.ts` | Runs on protected routers |
| Permission gate | `middleware/require-permission.ts` | Checks `req.user.permissions` |

JWT payload carries `sub` (user id), `roles`, `permissions`, and `ver`. `ver` is the user's `tokenVersion` at login. Each of these bumps it, so every session issued before it ends: a password reset, a password change, a confirmed email change, **Log out everywhere**, and a role change by an admin. `middleware/auth.ts` rejects a token whose `ver` no longer matches (or whose account is inactive). A browser that makes a password change, or a confirmed email change while signed in as that user, is re-issued a cookie with the new `ver`, so it stays signed in. Permissions come from the token, so most routes avoid extra DB lookups for authorization.

### Authorization layers

1. **Authentication** — `auth` middleware: is there a valid session?
2. **Permission** — `requirePermission('content:manage_own')` or `users:manage`: does the JWT include the right capability?
3. **Ownership** — `lib/ownership.ts`: does this row belong to `req.user.id`? (Admins with `content:manage_any` can bypass ownership.)

```mermaid
flowchart TD
    Request["Incoming request"]
    Auth{"auth:<br/>valid cookie?"}
    Perm{"requirePermission:<br/>JWT has permission?"}
    Own{"ownership:<br/>row.userId === user.id<br/>or manage_any?"}
    Service["service logic"]
    Deny401["401 Unauthorized"]
    Deny403["403 Forbidden"]
    Deny404["404 Not found"]

    Request --> Auth
    Auth -->|no| Deny401
    Auth -->|yes| Perm
    Perm -->|no| Deny403
    Perm -->|yes| Own
    Own -->|no access| Deny403
    Own -->|not found| Deny404
    Own -->|ok| Service
```

---

## 9. Validation and errors

### Input validation

`validate()` middleware runs Zod schemas from contracts against `body`, `params`, and `query`. On success it **replaces** `req.body` / `req.params` / `req.query` with parsed, typed values.

### Error handling

Services and middleware throw `AppError` (from `lib/errors.ts`). The global `errorHandler` converts them to JSON:

```json
{
  "message": "Validation failed",
  "code": "VALIDATION_ERROR",
  "errors": [{ "field": "name", "message": "Required" }]
}
```

```mermaid
flowchart LR
    Svc["service throws AppError"]
    Route["route calls next(err)"]
    Handler["errorHandler"]
    Client["client gets JSON + status"]

    Svc --> Route
    Route --> Handler
    Handler --> Client
```

| Helper | HTTP status | When |
|--------|-------------|------|
| `validationError` | 422 | Zod / field errors |
| `unauthorized` | 401 | Missing or bad session |
| `forbidden` | 403 | Logged in but not allowed |
| `notFound` | 404 | Row does not exist |
| `conflict` | 409 | Business rule violation (e.g. delete category with topics) |
| `badRequest` | 400 | Other client mistakes |
| Prisma `P2025` | 404 | Mapped in `errorHandler`: the row was deleted by a concurrent request |
| Prisma `P2003` | 409 | Mapped in `errorHandler`: a referenced row was deleted meanwhile (e.g. Player Done racing an account deletion) |
| (unknown) | 500 | Logged server-side, generic message to client |

---

## 10. Data flow: inside and outside

### Outside → in (write path)

```mermaid
flowchart LR
    subgraph external [External]
        UI["Browser form"]
    end

    subgraph ingress [Ingress]
        HTTP["HTTP JSON / multipart"]
        Val["Zod validation"]
        AuthZ["auth + permissions"]
    end

    subgraph core [Backend core]
        Svc["service"]
        Tx["prisma.$transaction"]
    end

    subgraph stores [Stores]
        PG[(PostgreSQL)]
        FS["media files<br/>(uploads/ or Vercel Blob)"]
    end

    UI --> HTTP --> Val --> AuthZ --> Svc
    Svc --> Tx --> PG
    Svc --> FS
```

### Inside → out (read path)

```mermaid
flowchart LR
    PG[(PostgreSQL)]
    Prisma["Prisma query + include"]
    Svc["service"]
    DTO["toXxxDto() mapper"]
    JSON["res.json()"]
    UI["Browser"]

    PG --> Prisma --> Svc --> DTO --> JSON --> UI
```

**Important:** Prisma returns database-shaped objects (snake_case fields mapped in schema, relations as nested objects). Services map them to **contract DTOs** before sending JSON. The frontend never sees `passwordHash`, internal ids it does not need, or Prisma-specific shapes.

### Media: two storage paths

| Step | Where |
|------|--------|
| Upload `POST /media/upload` | File bytes → storage driver (`lib/storage.ts`): `local` writes `uploads/<storageKey>`, `vercel-blob` uploads a public blob and keeps its URL as `storageKey`; metadata → `media_assets` table |
| Reference in card | Card block stores `mediaAssetId`; response includes `mediaUrl` (`lib/media-url.ts`): `/api/v1/media/files/:storageKey` for local keys, the blob URL unchanged for `vercel-blob` |
| Serve `GET /media/files/:storageKey` | Lookup in DB → `res.sendFile` from disk (`local`) or redirect to the blob URL (`vercel-blob`) |

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant Med as media module
    participant Disk as storage driver
    participant DB as PostgreSQL
    participant Ent as entities module

    FE->>Med: POST /media/upload (multipart)
    Med->>Disk: write file
    Med->>DB: INSERT media_assets
    Med-->>FE: { id, url, mimeType, … }

    FE->>Ent: POST …/entities { blocks: [{ blockType: image, mediaAssetId }] }
    Ent->>DB: INSERT card + blocks
    Ent-->>FE: card with mediaUrl in block

    FE->>Med: GET /media/files/:storageKey
    Med->>DB: find asset
    Med->>Disk: read file
    Med-->>FE: image bytes
```

---

## 11. Transactions and complex writes

The **`entities`** module is the most complex: saving a card can touch `entities`, `entity_blocks`, `list_block_rows`, and reference `media_assets`.

`prisma.$transaction` ensures **all-or-nothing** writes — if one insert fails, everything rolls back.

Used in:
- `entities.service` — create/update card with many blocks
- `auth.service` — reset password + mark token used; verify email + mark token used

---

## 12. Module interaction cheat sheet

| From | To | How they interact |
|------|-----|-------------------|
| Frontend | `*.routes.ts` | HTTP to `/api/v1/...`; auth via httpOnly cookie (`credentials: 'include'`) |
| `*.routes.ts` | `*.service.ts` | Direct function call in same module folder |
| `*.routes.ts` | `middleware/` | Express middleware chain |
| `*.routes.ts` | `@remindme/contracts` | Import Zod schemas for `validate()` |
| `*.service.ts` | `lib/prisma` | All database access |
| `*.service.ts` | `lib/ownership` | Verify user owns category/topic/card |
| `*.service.ts` | `lib/errors` | Throw typed errors |
| `auth.service` | `lib/jwt` | Sign tokens at login |
| `middleware/auth` | `lib/jwt` | Verify tokens on each request |
| `app.ts` | all `*.routes.ts` | Mount routers; no business logic |
| Modules | Other modules | **Avoid** — share via `lib/` or contracts |

---

## 13. Mental model for debugging

When something breaks, follow the request **down the stack**:

1. **URL wrong?** → Check `app.ts` mount path and route param names (`:categoryId`, `:topicId`).
2. **401?** → Cookie missing/expired → `middleware/auth.ts`, login flow, CORS `credentials`.
3. **403?** → Permission or ownership → JWT permissions vs `requirePermission` vs `lib/ownership.ts`.
4. **422?** → Body/params failed Zod → contracts schema vs what frontend sends.
5. **404?** → `ownership.ts` or service `findUnique` — id wrong or row belongs to another user.
6. **409?** → Business rule in service (e.g. delete category with topics).
7. **500?** → Unhandled exception — check server logs; often a Prisma constraint (other than P2025/P2003, which are mapped) or missing `next(error)` in route.

---

## 14. File map (quick reference)

```
backend/
  prisma/
    schema.prisma       # DB tables (source of truth with DATABASE.md)
    migrations/         # SQL migration history
    seed-base.ts          # roles, permissions
    seed-dev.ts           # dev admin
  src/
    server.ts             # local dev: start listening
    app.ts                # Express wiring + route mounts; default export is the Vercel handler
    config/env.ts         # validated environment
    lib/
      prisma.ts           # singleton PrismaClient
      errors.ts           # AppError + helpers
      jwt.ts              # sign/verify JWT (sub, roles, permissions, ver), cookie name
      mailer.ts           # sendMail (MAIL_DRIVER: console, mailpit or resend) and buildAppLink for emailed links; takes { to, subject, text, html }
      storage.ts          # media storage driver: local disk or Vercel Blob (STORAGE_DRIVER)
      ownership.ts        # getCategory/Topic/EntityForUser + getTopicByIdForUser
    middleware/
      auth.ts             # cookie → req.user
      require-permission.ts
      validate.ts         # Zod parse body/params/query
      error-handler.ts    # last middleware — JSON errors
    modules/
      auth/               # register, login, logout, logout-all, me, me/settings (language), password reset, email verification
        emails/           # one template per email, each taking { language: uk | en } (the account's users.language) and returning { subject, text, html } in that language; layout.ts is the shared HTML shell
      categories/         # CRUD root of content tree
      topics/             # nested under category
      entities/           # nested under topic; blocks; revise/skip; first card (/entities/first)
      player/             # POST /player/batch — pack order from lib/player-order.ts (pickPack); POST /player/opened — users.player_opened_at
      media/              # upload + serve files
      users/              # admin user management
      admin/              # GET /admin/overview — admin Overview numbers
      feedback/           # POST /feedback (guest or signed in; 5 an hour per IP); admin list, open / mark read, reply by email under /admin/feedback
        emails/           # reply-feedback.ts: the reply email in uk and en; the admin's title and text go out as written
    openapi/spec.ts       # Swagger UI at /api/docs (dev only)
```

---

## 15. Glossary

| Term | Meaning in this project |
|------|-------------------------|
| **Module** | Folder under `modules/<domain>/` with `routes` + `service` |
| **DTO** | Data Transfer Object — the JSON shape defined in contracts |
| **Middleware** | Function that runs before your route handler; can modify `req` or stop the request |
| **Prisma** | ORM that generates TypeScript types from `schema.prisma` and runs queries |
| **Contract** | Shared Zod schema + types in `@remindme/contracts` |
| **Monolith** | One backend process/deployment (not split into microservices) |
| **Transaction** | Group of DB operations that commit together or roll back together |

---

*This document reflects the architecture described in the backend scaffold plan and the current `backend/src` implementation.*

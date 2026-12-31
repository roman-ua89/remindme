# RemindMe — Application Architecture

Defines **how the codebase is organized**: folder layout, ownership boundaries, and where code belongs. This document is the source of truth for file-system structure.

The repository is an **npm workspaces monorepo** with three application/library packages:

| Package | Path | Role |
|---------|------|------|
| Frontend | `frontend/` | Client SPA — consumes the backend over HTTP |
| Backend | `backend/` | Express REST API — validates and serves contract DTOs |
| Contracts | `packages/contracts/` | Shared Zod schemas + inferred types (`@remindme/contracts`) |

Frontend conventions below apply under `frontend/`. Backend layout is summarized in [TECH_STACK.md §15](TECH_STACK.md). Shared API contracts are defined in [TECH_STACK.md §12](TECH_STACK.md) and summarized in **§2.1** below.

For product behavior, see [PRODUCT.md](PRODUCT.md). For frontend libraries and runtime conventions, see [TECH_STACK.md](TECH_STACK.md).

---

## 1. Architecture pattern (frontend)

The frontend uses **Pattern 3 — Hybrid layout**:

- **Domain logic lives in `features/`** — each product area owns its API calls, query hooks, forms, and UI.
- **Infrastructure stays global** — shared HTTP client, query client, route tree, and cross-route Zustand stores live in `lib/` and `stores/`.
- **Routes stay thin** — `src/routes/` maps URLs to feature pages; no business logic in route files.
- **Shared UI is promoted deliberately** — start in a feature; move to `components/shared/` only when two or more features need the same component.

```mermaid
flowchart TB
    subgraph routes [src/routes]
        RouteFiles[Thin route modules]
    end
    subgraph features [src/features]
        Auth[auth]
        Categories[categories]
        Topics[topics]
        Cards[entities]
        Player[player]
        Media[media]
    end
    subgraph contracts [packages/contracts]
        DTOs[Zod schemas and types]
    end
    subgraph shared [Shared layers]
        Components[components/]
        Lib[lib/]
        Stores[stores/]
    end
    RouteFiles --> features
    features --> Components
    features --> Lib
    features --> Stores
    features --> DTOs
    Components --> Lib
```

---

## 2. Repo layout

```
remindme/
  package.json                 # workspaces: ["frontend", "backend", "packages/*"]
  packages/
    contracts/                 # @remindme/contracts — shared API Zod schemas + types
      package.json
      src/
        auth.ts
        categories.ts
        topics.ts
        entities.ts
        common/
  frontend/                    # client SPA
    docs/
      PRODUCT.md
      PLAYER.md
      TECH_STACK.md
      ARCHITECTURE.md        ← this document
    public/
    src/
    components.json          # shadcn CLI config
    index.html
    package.json
    vite.config.ts
    tsconfig.json
    eslint.config.js
  backend/                   # Express API
    prisma/
    src/
    package.json
```

| Path | Purpose |
|------|---------|
| `packages/` | Workspace libraries consumed by apps — not deployed alone |
| `packages/contracts/` | Single source of truth for REST request/response DTOs and validation schemas |
| `packages/contracts/src/` | Contract source files — one module per API domain |
| `frontend/` | Frontend package — Vite + React SPA |
| `frontend/docs/` | Product spec, tech stack, architecture — no application code |
| `frontend/public/` | Static assets served as-is (favicon, robots.txt) |
| `frontend/src/` | Frontend application source — routes, features, components, lib, stores |
| `backend/` | Backend package — Express, Prisma, domain modules |

### 2.1 `packages/` and `packages/contracts/` explained

| Folder | What it is | What goes here | What does **not** go here |
|--------|------------|----------------|---------------------------|
| **`packages/`** | Container for **shared workspace packages**. Any code both apps need can live here as separate npm packages. | `contracts/` today; later maybe `eslint-config`, `tsconfig` bases | Application entrypoints, React pages, Express routes |
| **`packages/contracts/`** | The **`@remindme/contracts`** npm package — the **wire format** between frontend and backend. | Zod schemas, `z.infer` types, shared enums, pagination/error shapes | Prisma types, React components, env secrets, DB queries |
| **`packages/contracts/src/`** | Package **implementation** (like `frontend/src/` is for the SPA). | `categories.ts`, `entities.ts`, `common/errors.ts` | Feature UI, route handlers, `api.ts` Axios wrappers |

**Mental model:** `contracts` = the API agreement; `frontend` = how the UI calls it; `backend` = how the server enforces and persists it.

**Alternative package names** (same pattern, different labels): `packages/schemas` → `@remindme/schemas`, or `packages/api-types` → `@remindme/api-types`. RemindMe standardizes on **`contracts`** — see [TECH_STACK.md §12.9](TECH_STACK.md).

---

## 3. Frontend source tree (overview)

Paths below are relative to `frontend/`.

```
src/
  main.tsx                   # React entry — mounts app, providers
  index.css                  # Tailwind + CSS variable theme
  routeTree.gen.ts           # auto-generated by TanStack Router — do not edit
  routes/                    # file-based routing (URLs)
  features/                  # domain modules
  components/
    ui/                      # shadcn/ui primitives
    layout/                  # app shells, nav
    shared/                  # cross-feature UI (promoted when reused)
  lib/                       # app-wide utilities and clients
  stores/                    # Zustand — cross-route client state
  hooks/                     # hooks used by 2+ features only
  i18n/                      # i18next setup; locales/{uk,en}/ with one JSON file per area (uk default)
```

Path alias: **`@/`** → `src/`.

---

## 4. `src/routes/` — routing layer

TanStack Router **file-based routes**. Each file (or folder + `index.tsx`) defines a URL segment. The Vite plugin generates `routeTree.gen.ts`.

**Responsibility:** URL structure, layouts, auth guards, search-param validation, route loaders that prefetch data.

**Not allowed here:** form schemas, Axios calls, card constructor business logic, large page JSX.

### Structure

Aligned with [PRODUCT.md §3.1](PRODUCT.md) — Category → Topic → Card hierarchy.

| Page | Route |
|------|-------|
| Home (public landing; sign-in, create account and forgot password dialog via `?auth=`; stats when logged in) | `/` |
| Reset password (from the reset email) | `/auth/reset-password?token=` |
| Verify email (from the verification email) | `/auth/verify-email?token=` |
| Category list | `/categories` |
| Category detail | `/categories/$categoryId` |
| Topic detail | `/categories/$categoryId/topics/$topicId` |
| Card constructor (create) | `/categories/$categoryId/topics/$topicId/entities/new` |
| Card constructor (edit) | `/categories/$categoryId/topics/$topicId/entities/$entityId` |
| First card (Card constructor with no category or topic in the URL) | `/cards/new` |
| Player | `/player` (search params: `categoryId` \| `topicId` \| `entityId` \| `scope=all`) |
| Send feedback (guests and signed-in users) | `/feedback` (search params: `type`, `from`) |
| About (guests and signed-in users) | `/about` |
| How it works (guests and signed-in users) | `/how-it-works` |
| Account settings: Profile, Password & security, Delete account (signed in) | `/account`, `/account/security`, `/account/delete` |
| Administration › Feedback (`users:manage`) | `/account/admin/feedback`, `/account/admin/feedback/$feedbackId` |

Category creation uses a **popover on the Categories page** (`/categories`) — no dedicated route.

```
src/routes/
  __root.tsx                   # root layout — providers, global outlet, devtools, auth guard
  index.tsx                    # / — public Home (landing; auth dialog via ?auth=; stats when logged in)
  auth/
    route.tsx                  # auth layout (no app chrome)
    login.tsx                  # legacy /auth/login — redirects to /?auth=login
    reset-password.tsx         # /auth/reset-password?token= — opened from the reset email
    verify-email.tsx           # /auth/verify-email?token= — opened from the verification email
  about.tsx                     # /about — About page (public; no search params)
  how-it-works.tsx              # /how-it-works — How it works page (public; no search params)
  feedback.tsx                  # /feedback — Send feedback page (public; search: type, from)
  _app/
    route.tsx                  # pathless layout — nav, header, outlet
    player.tsx                 # /player — revision (search: categoryId | topicId | entityId | scope=all)
    cards/
      new.tsx                  # /cards/new — first card; no category or topic in the URL
    categories/
      index.tsx              # /categories — category list
      $categoryId/
        index.tsx              # /categories/$categoryId — category detail (topics list)
        topics/
          $topicId/
            index.tsx          # /categories/$categoryId/topics/$topicId — topic detail (cards list)
            entities/
              new.tsx          # card constructor (create)
              $entityId.tsx    # card constructor (edit)
```

### File roles

| File | Role |
|------|------|
| `__root.tsx` | Wraps entire app: `QueryClientProvider`, router outlet, toasts, error boundaries |
| `auth/route.tsx` | Centered auth layout; no main navigation |
| `_app/route.tsx` | Authenticated shell: sidebar/tab nav, header, `<Outlet />` |
| `*.tsx` leaf routes | `beforeLoad` guard, optional loader, render one feature page component |
| `routeTree.gen.ts` | Generated route tree — commit to git; never hand-edit |

### Conventions

- **`beforeLoad`** guards: `__root.tsx` sends guests to `/?auth=login` (the Home page opens the sign-in view of the auth dialog) for every route except the public ones (`/`, `/auth/reset-password`, `/auth/verify-email`); `_app/route.tsx` applies the same rule to app routes.
- **Loaders** prefetch Query data when it avoids a loading waterfall (e.g. topic name on card constructor page).
- **Search params** encode shareable UI state when needed (e.g. Player scope on `/player`, filter flags on topic detail).
- **Page components** are imported from `features/*/components/*Page.tsx` (or similar), not defined inline in route files.

---

## 5. `src/features/` — domain modules

Each subdirectory maps to a **product domain** from [PRODUCT.md](PRODUCT.md). A feature is self-contained: it owns HTTP functions, types, Query hooks, Zod schemas, and feature-specific components.

### Standard feature layout

Most features follow this shape:

```
features/<domain>/
  api.ts              # Axios functions + request/response types (or imports from types.ts)
  types.ts            # re-exports from @remindme/contracts (optional)
  queries/            # one file per hook — each exports useQuery / useInfiniteQuery / useMutation
  schemas.ts          # re-export or extend contract schemas; client-only form fields
  components/         # feature-specific UI
  index.ts            # optional public exports for other features
```

Not every feature needs every file. Add `types.ts` when re-exports clarify imports; keep `schemas.ts` only where forms exist.

Each feature maps to a **contracts module** (`packages/contracts/src/categories.ts` ↔ `features/categories/`).

### Query and mutation hooks (`queries/`)

Each **API operation** gets its own hook file under `features/<domain>/queries/`. One exported hook per file — no combined `queries.ts`.

| Rule | Detail |
|------|--------|
| **One file = one hook** | Each file exports a single `useQuery`, `useInfiniteQuery`, or `useMutation` wrapper |
| **File naming** | kebab-case, mirrors hook name: `use-categories.ts` → `useCategories`, `use-create-category.ts` → `useCreateCategory` |
| **`api.ts` stays pure** | Axios functions only; hooks call them via `queryFn` / `mutationFn` |
| **Query keys** | Import from `lib/query-keys.ts` — do not inline key arrays in hooks |
| **Invalidation** | Mutation hooks invalidate the narrowest keys in `onSuccess` |

```
features/categories/queries/
  use-categories.ts           # useQuery
  use-create-category.ts      # useMutation
  use-delete-category.ts      # useMutation
```

```typescript
// features/categories/queries/use-categories.ts
import { useQuery } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { getCategories } from '../api';

export function useCategories() {
  return useQuery({
    queryKey: queryKeys.categories.all,
    queryFn: getCategories,
  });
}
```

```typescript
// features/categories/queries/use-create-category.ts
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { queryKeys } from '@/lib/query-keys';
import { createCategory } from '../api';

export function useCreateCategory() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createCategory,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.categories.all });
    },
  });
}
```

Components import hooks directly from the file (e.g. `@/features/categories/queries/use-categories`). An optional `queries/index.ts` barrel re-export is allowed but not required.

### Type colocation (API contracts)

**Do not use a global `frontend/src/types/api/` folder.**  
**Do not hand-write duplicate DTO interfaces** — import from `@remindme/contracts` and re-export next to the feature API layer for ergonomics.

| Layer | Location | Role |
|-------|----------|------|
| **Source of truth** | `packages/contracts/src/*.ts` | Zod schemas + `z.infer` types |
| **Feature consumption** | `features/<domain>/api.ts`, `types.ts` | Import/re-export contract types; Axios functions typed against them |
| **Forms** | `features/<domain>/schemas.ts` | Re-export contract schemas when form = API payload; extend locally for client-only fields |

| Approach | When to use |
|----------|-------------|
| **Types in `api.ts`** | Small modules — import `Category` from contracts inline |
| **Separate `types.ts`** | Re-export contract types for cleaner imports within the feature |

```typescript
// packages/contracts/src/categories.ts — defined once
export const categorySchema = z.object({ id: z.string().uuid(), name: z.string(), topicCount: z.number() });
export type Category = z.infer<typeof categorySchema>;
```

```typescript
// features/categories/types.ts — re-export for colocation (no duplication)
export type { Category, CreateCategoryInput } from '@remindme/contracts/categories';
```

```typescript
// features/categories/api.ts
import type { Category } from '@remindme/contracts/categories';

export async function getCategories(): Promise<Category[]> {
  const { data } = await apiClient.get<Category[]>('/categories');
  return data;
}
```

```typescript
// features/entities/types.ts — larger module: re-export list/page types from contracts
export type { Entity, EntityListPage, CreateEntityPayload } from '@remindme/contracts/entities';
```

**Form and UI-only types** stay in `schemas.ts` (extend contract schemas) or next to the component — not mixed into API types unless they are the same shape.

**Cross-feature API types:** import from the owning feature's re-exports (e.g. topics imports `EntityRow` from `@/features/entities/components/EntityRow`) or directly from `@remindme/contracts/entities`. Never copy DTO field lists into a second file.

---

### 5.1 `features/auth/`

Sign in, create account, forgot password and check your email (one dialog on Home, driven by the `auth` search param), reset password and verify email (pages opened from email links; the verification link only verifies, then the sign-in view opens), and the current-user query.

```
features/auth/
  api.ts              # one pure Axios function per endpoint: login, register, logout, logoutEverywhere, getCurrentUser, forgotPassword, resetPassword, verifyEmail, resendVerification
  constants.ts        # AUTH_LINK_CLASS_NAME, AUTH_VIEWS; HistoryState.registeredEmail, the email prefilled in the check-email view
  queries/
    current-user-query.ts     # queryOptions for the current user (guest = null); used by the route guards
    use-current-user.ts
    use-login.ts
    use-register.ts
    use-logout.ts
    use-logout-everywhere.ts
    clear-session-queries.ts  # cache cleanup shared by both logouts, login, reset and an ended session
    use-forgot-password.ts
    use-reset-password.ts
    use-verify-email.ts
    use-resend-verification.ts
  schemas.ts          # loginFormSchema, registerFormSchema, forgotPasswordFormSchema, resetPasswordFormSchema, resendVerificationFormSchema, newPasswordFormSchema
  components/
    AuthDialog.tsx            # "Log in" header button + the one dialog on Home; the view comes from the auth search param
    LoginForm.tsx             # sign-in view
    RegisterForm.tsx          # create account view
    ForgotPasswordForm.tsx    # forgot password view
    CheckEmailView.tsx        # check-email view (after registration, or from Send a new link); Resend link form
    ResetPasswordPage.tsx     # /auth/reset-password (opened from the reset email)
    VerifyEmailPage.tsx       # /auth/verify-email (opened from the verification email); success opens the sign-in view on Home
  utils/
    session-ended.ts          # handleSessionEnded: a 401 outside /auth makes a signed-in tab a guest and opens sign-in
```

| File | Contents |
|------|----------|
| `api.ts` | Auth endpoints; types come from `@remindme/contracts/auth` |
| `queries/*` | One hook per file; mutations update or invalidate the current-user query |
| `utils/session-ended.ts` | What a `401` outside `/auth` does; `main.tsx` passes it to `setSessionEndedHandler` in `lib/api-client.ts` |
| `schemas.ts` | Form schemas that extend the contract schemas (`confirmPassword` on register and reset) |

---

### 5.2 `features/categories/`

Categories page (`/categories`): category list, create category via popover, rename/delete via icon-only buttons on each row.

```
features/categories/
  api.ts
  types.ts            # Category, CreateCategoryInput — from @remindme/contracts/categories
  queries/
    use-categories.ts
    use-create-category.ts
    use-delete-category.ts
  schemas.ts          # re-export createCategorySchema from contracts
  components/
    CategoriesPage.tsx
    CategoryList.tsx
    CategoryCard.tsx
    AddCategoryPopover.tsx   # category name only — on the Categories page
    EmptyCategoryPrompt.tsx
    # PlayButton imported from features/player — embedded in CategoryCard
```

| Component | Used on |
|-----------|---------|
| `CategoriesPage.tsx` | `/categories` |
| `AddCategoryPopover.tsx` | `/categories` (embedded in CategoriesPage) |

---

### 5.2b `features/home/`

Public Home page (`/`). Guests see the hero with the example card, **How it works** (three steps) and the sign-up block. Logged-in users see the first-card panel until they have ever created a card; then the tree panel, with the charts once the Player has been opened.

```
features/home/
  components/
    HomePage.tsx            # header, then GuestHome or SignedInHome
    GuestHome.tsx           # guest split hero (text, Create an account, See how it works; ExampleCard on the right), then HowItWorks and GuestCallToAction
    GuestHome.test.tsx      # Vitest: See how it works scrolls to the steps, without navigating; reduced motion scrolls at once
    HowItWorks.tsx          # the three steps with pictures, one per language (step-N.uk.png / step-N.en.png)
    HowItWorks.test.tsx     # Vitest: three steps; the pictures follow the current language
    GuestCallToAction.tsx   # dark block at the foot of the guest Home: title, text, Create an account, decorative tree
    SignedInHome.tsx        # tip, then FirstCardPanel, or TreeCard alone until playerOpened, then TreeCard + charts; by firstEntityCreated and playerOpened from the library stats, which also feed includedEntitiesCount to TreeCard
    SignedInHome.test.tsx   # Vitest
    SignedInHome.stats-error.test.tsx  # Vitest, with the real TreeCard: a failed stats request must not loop
    FirstCardPanel.tsx      # text, "Create my first card" (→ /cards/new) and the example card
    ExampleCard.tsx         # example card with the subject switch; client state only, nothing is saved
    ExampleCard.test.tsx    # Vitest
    TreeCard.tsx            # tree, drops, the drop rule (or the first-recall rule before playerOpened), LibraryStats before playerOpened or MemoryBar after it, "Revise my cards" (before playerOpened, when includedEntitiesCount is at least 1) and "Open my categories"
    TreeCard.test.tsx       # Vitest: the rule line and the buttons in both states
    LibraryStats.tsx        # Categories / Topics / Cards counts from GET /stats/library (state B)
    MemoryBar.tsx           # state C: included cards by memory state as one bar with a legend, from GET /stats/library
```

### 5.2c `features/activity/`

Daily revised/skipped counts for the Home chart (`GET /activity/daily?month=YYYY-MM`, contracts `@remindme/contracts/activity`).

```
features/activity/
  api.ts                        # getDailyActivity(month)
  types.ts                      # re-exports DailyActivityDay / DailyActivityResponse
  queries/
    use-daily-activity.ts       # useQuery, staleTime 1 day, keepPreviousData between months
  components/
    DailyActivityChart.tsx      # shadcn Chart (recharts) stacked bars + Prev month / Next; zero-fills the month
```

- The API is sparse (only days with activity); the component fills every day of the month with zeros.
- The response also carries `firstActivityDate`; **Prev month** is disabled once the shown month reaches that month (or the current month when it is `null`), and while the previous month is still loading.
- `lib/api-client.ts` sends `X-Timezone` (browser IANA zone) on every request so the backend buckets Done/Skip into the user's local day.
- Cache: `queryKeys.activity.all` is invalidated by `use-mark-done` / `use-mark-skip`, so Home refetches on the next visit after any Player click; otherwise data stays fresh for a day.
- Colors: `--chart-revised` / `--chart-skipped` tokens in `src/index.css` (light + dark).

---

### 5.2d `features/onboarding/`

First-run tips for signed-in users ([PRODUCT.md §3.6](PRODUCT.md)): the Getting started panel (Tip 1 or Tip 2) on Home, Categories, Topics, Cards and the Constructor, and the Player's How revision works panel ([PLAYER.md §7.2](PLAYER.md)). It makes no API calls of its own: it reads the current user (`features/auth`) and the library stats (`features/stats`).

```
features/onboarding/
  hooks/
    use-onboarding.ts           # tip for the page (1 | 2 | null) and dismiss(); signed-in pages only
  utils/
    get-onboarding-tip.ts       # pure: (stats, flags) → 1 | 2 | null
    get-onboarding-tip.test.ts  # Vitest
    is-onboarding-pending.ts    # pure: no card yet or Player never opened; used by use-onboarding and the header timer
    tip-flags.ts                # "Got it" flags in sessionStorage, per user
    find-next-focusable.ts      # element that takes focus after "Got it"
  components/
    GettingStarted.tsx          # Getting started panel for Tip 1 (step 1 current) or Tip 2 (step 2), prop page
    PlayerTip.tsx               # Tip 3; shown and hidden by PlayerPage
```

- `useLibraryStats` uses a 30 s stale time while onboarding is pending (no card created yet, or the Player never opened), otherwise the usual one day.
- `firstEntityCreated` and `playerOpened` come from `GET /stats/library`. Both are sticky: the server sets each once, and the frontend never clears them.
- The "Got it" flags are `remindme:tip1-dismissed:<userId>` and `remindme:tip2-dismissed:<userId>` in `sessionStorage`.
- Tip 3 needs no flag: `PlayerPage` reads `playerOpened` once on mount, writes `true` into the stats cache and sends `POST /player/opened`.

---

### 5.2e `features/language/`

The header's language switcher ([PRODUCT.md §3.7](PRODUCT.md)), the hook behind it, and the sync that applies the account's language. The i18next setup and the locale files live in `src/i18n/` (see [TECH_STACK.md §3](TECH_STACK.md)); this feature decides when the language changes.

```
features/language/
  hooks/
    use-language.ts             # current language and setLanguage() for the switcher; saves a signed-in user's pick
  components/
    LanguageSwitcher.tsx        # radio group UA / ENG with flags, rendered by AppHeader
    AccountLanguageSync.tsx     # renders nothing; applies the account's saved language once the user loads. Mounted once in routes/__root.tsx
```

- A guest's choice goes to `localStorage` (`remindme_language`). A signed-in user's choice is also saved with `PATCH /auth/me/settings`; the mutation `features/account/queries/use-update-user-settings.ts` replaces the cached current user.
- `AccountLanguageSync` is mounted in `__root`, so the account's saved language applies on every page, including those without the header (the Player, `/auth/*`). It runs only when the current user's saved language changes, and does nothing for a guest. If the save fails, the page switches back to the previous language.

---

### 5.2f `features/feedback/`

The Send feedback page (`/feedback`) and its form. The API is `POST /feedback` (contracts `@remindme/contracts/feedback`); the admin side lives in `features/admin/`.

```
features/feedback/
  api.ts                        # sendFeedback(input): POST /feedback, for guests and signed-in users
  types.ts                      # re-exports the contract types
  schemas.ts                    # form schema: type, subject, message; email for guests only
  queries/
    use-send-feedback.ts        # useMutation; success toast; field errors stay under their fields
  utils/
    build-feedback-payload.ts   # form values to the POST body; page, app version, browser and screen size only for Bug
  components/
    FeedbackPage.tsx            # the page: header, breadcrumb, title, form; type preselected from the route
    FeedbackTypeSwitch.tsx      # Idea / Bug / Other pill radio group
```

- `routes/feedback.tsx` validates the `type` search param (default `idea`) and `from` (`getSafeRedirect`). `/feedback` is in `PUBLIC_PATHNAMES` (`lib/auth.ts`).
- The footer (`components/layout/SiteFooter.tsx`) and the **Found a bug?** pill (`FoundBugButton.tsx`) link here with the current path as `from`.
- Strings go through `locales/{en,uk}/feedback.json`.

### 5.2g `features/admin/`

Administration pages (`users:manage`). `routes/_app/account/admin.tsx` is the guard and an `Outlet` for both pages below it: Overview is `admin/index.tsx`, Feedback is `admin/feedback/` (list and one message). Admin strings stay English.

```
features/admin/
  api.ts                                # overview; feedback list, unread count, open, mark read / unread, reply
  types.ts                              # re-exports the admin and feedback contract types
  schemas.ts                            # list search (filter, page); the reply form uses the contract schema
  queries/
    use-admin-feedback-list.ts          # one page for a filter
    use-admin-feedback-unread-count.ts  # the nav badge
    use-admin-feedback.ts               # one message; opening it marks it read on the server
    use-set-admin-feedback-read.ts      # mark read / unread
    use-reply-to-admin-feedback.ts      # send the reply
  utils/
    feedback-list.ts                    # page size 5, filter to list query, pager window
    feedback-message.ts                 # reply title prefill, attached-context line
    relative-time.ts
  components/
    AdminPageFrame.tsx                  # shell of every admin page: breadcrumb, heading, settings nav
    AdminFeedbackListPage.tsx           # list page; AdminFeedbackListCard.tsx holds the filter, rows and pager
    AdminFeedbackRow.tsx, AdminFeedbackFilterPill.tsx, AdminFeedbackPagination.tsx, AdminFeedbackTypeChip.tsx
    AdminFeedbackDetailPage.tsx         # one message; AdminFeedbackDetailCard.tsx holds the message and the reply
    AdminFeedbackReplyForm.tsx
    AdminOverviewPage.tsx, AdminOverviewCard.tsx (and the tile and chart parts)  # Overview
```

- The Feedback nav item is a link in `AccountSettingsNav` (`features/account/`) with the unread count from `use-admin-feedback-unread-count`.
- The keys are in `lib/query-keys.ts` (`queryKeys.admin.feedback`). Mark read / unread refetches the lists and the unread count.

### 5.2h `features/about/`

The About page (`/about`): what RemindMe is, why it exists, how it works, the tree, the principles and a call to action. Public, for guests and signed-in users. It reads the current user (for **Log in**) and makes no API calls.

```
features/about/
  components/
    AboutPage.tsx               # the page: AppHeader, then the sections in one column (max 760px)
    AboutPage.test.tsx          # Vitest: Log in for guests only, opens the sign-in dialog; See how it works does nothing; both languages render
```

- `routes/about.tsx` has no search params and renders `AboutPage` directly. `/about` is in `PUBLIC_PATHNAMES` (`lib/auth.ts`).
- The footer's **About** link (`components/layout/SiteFooter.tsx`) opens it; on the page itself **About** is plain current-page text.
- Strings go through `locales/{en,uk}/about.json`. The sprout is `TreeIllustration` at stage 1.
- The colours the design gives without a matching token are `about-*` tokens in `index.css`.

### 5.2i `features/not-found/`

The 404 page, shown for an address no route matches, to guests and signed-in users alike. It makes no API calls. The feedback link reads the current address through `components/layout/use-feedback-from.ts`.

```
features/not-found/
  components/
    NotFoundPage.tsx            # the page: AppHeader, then the 404 figure, eyebrow, title, body, Go to Home and the feedback line
    NotFoundPage.test.tsx       # Vitest: Go to Home opens /; the feedback link opens Bug with the address as from; both languages render
    NotFoundRouting.test.tsx    # Vitest: a guest sees the page at an unmatched address and a signed-in user is not redirected from it; /categories still sends a guest to sign in
```

- `routes/__root.tsx` sets `notFoundComponent: NotFoundPage`. Its `beforeLoad` throws `notFound()` when a match carries `globalNotFound`, after the current user is fetched and before the auth redirect, so the guard cannot send a guest to sign in first.
- `main.tsx` sets `notFoundMode: 'root'`, so the page renders from the root route and is not nested in a child layout such as `_app`.
- The colours the design gives without a matching token are `not-found-*` tokens in `index.css`: `not-found-ground` for the ground line, `not-found-sun-ring` for the ring, and `shadow-not-found-sun` for the sun's lower shade.
- Strings go through `locales/{en,uk}/notFound.json`. The feedback line is a `Trans` with a `feedback` tag.

### 5.2j `features/how-it-works/`

The How it works page (`/how-it-works`): the app in five numbered pictures and a closing block. Public, for guests and signed-in users. It reads the current user (for the closing block) and makes no API calls.

```
features/how-it-works/
  components/
    HowItWorksPage.tsx          # the page: AppHeader, breadcrumb, title, the five PictureSections, then the closing block (not while the user loads)
    HowItWorksPage.test.tsx     # Vitest: title and five headings in both languages; the closing block for a guest, a signed-in user and while loading; the tree's drop texts
    PictureSection.tsx          # number badge, heading, short text, then the picture in a card
    LoopPicture.tsx             # picture 1: the three steps, with the stage 4 tree over the Learning and Memorized chips
    ScopePicture.tsx            # picture 2: the coloured areas for Home, a category, a topic and a card
    PackPicture.tsx             # picture 3: the five groups, the curves and the next pack
    TimelinePicture.tsx         # picture 4: one card's answers, day by day
    TreePicture.tsx             # picture 5: the six stages and three facts about the tree
    FactChip.tsx                # the small fact chips under a picture (muted, strong, success)
    PlayGlyph.tsx               # the ▶ inside a sentence; the locale text holds it as <play/>
```

- `routes/how-it-works.tsx` has no search params and renders `HowItWorksPage` directly. `/how-it-works` is in `PUBLIC_PATHNAMES` (`lib/auth.ts`).
- The footer's **How it works** link (`components/layout/SiteFooter.tsx`) opens it for guests and signed-in users; on the page itself it is plain current-page text.
- The pictures are HTML, not screenshots. They reuse `MemoryChip` (`features/entities`), `TreeIllustration` and `DropIcon` (`components/brand/`), and the drop limits from `LEVEL_DROPS` (`@remindme/contracts/score`).
- Strings go through `locales/{en,uk}/howItWorks.json`. The colours the design gives without a matching token are `how-*` tokens in `index.css`: the area fills and borders, and the arrow.

### 5.3 `features/topics/`

Category detail (topics list), topic detail (card list), add topic.

```
features/topics/
  api.ts
  types.ts            # Topic, CreateTopicInput — from @remindme/contracts/topics
  queries/
    use-topics.ts
    use-topic.ts
    use-create-topic.ts
    use-update-topic.ts
    use-delete-topic.ts
  schemas.ts          # re-export topic contract schemas
  components/
    CategoryDetailPage.tsx   # topics list + Add topic
    TopicDetailPage.tsx      # card list (Title rows); imports EntityRow from entities
    AddTopicDialog.tsx       # UI TBD per PRODUCT open decisions
    # PlayButton imported from features/player — embedded in topic rows
```

| Component | Used on |
|-----------|---------|
| `CategoryDetailPage.tsx` | `/categories/$categoryId` |
| `TopicDetailPage.tsx` | `/categories/$categoryId/topics/$topicId` |

---

### 5.4 `features/entities/`

Card constructor (create + edit), block editors, preview panel. A **card** is one piece of revisable information inside a topic ([PRODUCT.md §2](PRODUCT.md)) — configured with a required **Title** and 0–20 **constructor blocks** (Text, Code, Image, List, Link).

```
features/entities/
  api.ts                        # getEntities, createEntity, …; getFirstEntityTarget and createFirstEntity for /entities/first
  types.ts                      # Entity, EntityBlock, SaveEntityPayload, CreateFirstEntityInput — from @remindme/contracts/entities
  schemas.ts                    # entityConstructorFormSchema (form values)
  block-type-visuals.ts, markers.ts
  queries/
    use-entities.ts             # useQuery — list by categoryId + topicId
    use-entity.ts               # useQuery — single card with blocks
    use-create-entity.ts        # create in a topic (…/entities/new)
    use-create-first-entity.ts  # POST /entities/first; then opens the topic page
    use-first-entity-target.ts  # GET /entities/first; no cache, read on every visit to /cards/new
    use-update-entity.ts
    use-delete-entity.ts
    use-set-entity-marker.ts
    use-set-entity-visibility.ts
  components/
    EntitiesPage.tsx            # Topic detail: card list
    EntityConstructorPage.tsx   # …/entities/new and …/$entityId: loads the topic and the card, saves, deletes
    FirstEntityPage.tsx         # /cards/new: target from GET /entities/first, default names when there is no topic
    EntityConstructorForm.tsx   # the form both pages share: header, stepper, save note, panels, dialogs
    FirstCardSaveNote.tsx       # line above the panels: where the first card is saved
    EntityContentPanel.tsx      # left: Term and the blocks in order
    EntityTemplatesPanel.tsx    # right: switches, block templates, counter, Preview
    EntityPreview.tsx, EntityReadOnlyContent.tsx
    EntityList.tsx, EntityCard.tsx, EmptyEntityPrompt.tsx, AddEntityButton.tsx, EntityMarkerToggle.tsx, EntityMarkerDots.tsx, MemoryChip.tsx
    BlockEditorRouter.tsx, BlockPreviewRouter.tsx, BlockChrome.tsx, BlockPreviewChrome.tsx, BlockInsertPlaceholder.tsx
    blocks/                     # Text, Code, Image, List and Link editors and previews
  utils/
    block-factory.ts, to-form-values.ts, to-save-payload.ts
    when.ts                           # relative day of a card's last answer ("3 days ago"), in the current language
    refresh-after-entity-created.ts   # cache updates after any card create: stats first, then invalidate
```

| Concern | Owner |
|---------|-------|
| Card constructor UI | `EntityConstructorForm.tsx` (shared by `EntityConstructorPage.tsx` and `FirstEntityPage.tsx`) + panels |
| Block type editors | `components/blocks/*` — **Text** uses TipTap (`TextBlockEditor.tsx`); **Code** uses `@uiw/react-codemirror` (`CodeBlockEditor.tsx`); **Image** uses custom `ImageBlockEditor.tsx` (file picker + drag-drop); **Link** uses `LinkBlockEditor.tsx` (title + URL inputs); shared helpers in `lib/tiptap/` and `lib/codemirror/` |
| Zod validation | Re-export/extend `@remindme/contracts/entities` schemas (static block types) |
| Topic detail card list | `EntitiesPage.tsx` / `EntityCard.tsx` — Title, memory chip (`MemoryChip`), visibility switch, Play/Edit/Remove; meta line with the last answer (`when`) |
| In-form draft state | react-hook-form local state — not Zustand |

Card constructor routes delegate UI to this feature. Image blocks upload via `features/media/` (see §5.5).

---

### 5.5 `features/media/`

Multipart file upload for card constructor **Image** blocks. No dedicated route — consumed by `ImageBlockEditor` in `features/entities/`.

```
features/media/
  api.ts                      # uploadMedia() — POST /media/upload (FormData)
  types.ts                    # MediaAsset, UploadMediaResponse — from @remindme/contracts/media
  queries/
    use-upload-media.ts       # useMutation
```

| File | Contents |
|------|----------|
| `api.ts` | `uploadMedia(file)` → `{ mediaAssetId }`; uses `apiClient` with `multipart/form-data` |
| `queries/use-upload-media.ts` | Mutation hook; card save references returned `mediaAssetId` on image blocks |
| Upload UI | Custom `ImageBlockEditor` — centered file picker + drag-drop container; preview with remove (see [TECH_STACK.md §9](TECH_STACK.md)) |

**Backend mirror:** `backend/src/modules/media/` (`media.routes.ts`, `media.service.ts`).

---

### 5.6 `features/player/`

Revision flow — **Player** page at `/player` ([PRODUCT.md §3.5](PRODUCT.md), [PLAYER.md](PLAYER.md)). Shows one card at a time as read-only preview; **Done** / **Skip** mutate counters; the current pack and per-round shown ids live in `PlayerPage` state.

```
features/player/
  constants.ts                # PLAYER_BATCH_SIZE = 3
  api.ts                      # fetchPlayerBatch, markEntityDone, markEntitySkip, markPlayerOpened
  types.ts                    # PlayerScope, PlayerSessionState, PlayerBatchItem
  queries/
    use-player-batch.ts       # fetch / refill pack (includes round-reset)
    use-mark-done.ts          # useMutation — revised_count + 1; invalidates activity and stats.library (no refetch)
    use-mark-skip.ts          # useMutation — skipped_count + 1; invalidates activity and stats.library (no refetch)
  components/
    PlayerPage.tsx
    PlayerProgress.tsx        # pack-only Progress bar
    PlayerPreview.tsx         # read-only Title + blocks; EntityReadOnlyContent; RecallPanel replaces the blocks until Show answer
    PlayerActions.tsx         # Done / Skip buttons
    RecallPanel.tsx           # recall-mode panel with Show answer
    Kbd.tsx                   # key chip for Player hints
    PlayerBatchCompleteDialog.tsx  # Pack finished: two numbers, Stop for today / Next pack
    PlayerDepleted.tsx        # zero eligible cards
    PlayButton.tsx            # icon-only row action → /player with scope search param
    TodayPlayerTime.tsx       # header timer: today's Player time; hidden until a card exists and the Player was opened
    TodayPlayerTime.test.tsx  # Vitest
  utils/
    session.ts                # queue of full cards, shownEntityIds, round reset, progress, answer state
    open-blurred-blocks.ts    # recall card: code / list blur copies once the answer is open
```

| Component | Used on |
|-----------|---------|
| `PlayerPage.tsx` | `/player` |
| `PlayButton.tsx` | Home category rows, Category detail topic rows, Topic detail card rows (`EntityRow`) |
| `TodayPlayerTime.tsx` | `AppHeader`, for signed-in users on every page with the header |

| Concern | Owner |
|---------|--------|
| Read-only card render | `PlayerPreview.tsx` — same block renderers as card preview (TipTap HTML, CodeMirror read-only, Image, List, Link) |
| Pack + scheduling | `POST /api/v1/player/batch` (`pickPack`: due date and newness) + `utils/session.ts` queue ([PLAYER.md](PLAYER.md)) |
| Counter mutations | `use-mark-done.ts` / `use-mark-skip.ts`; invalidate `queryKeys.entities.*` and topic/category list keys |
| Next-card ready | Head of the in-memory pack (`queue[1]`) — no per-card GET or prefetch hook |
| Session state | `PlayerPage` React state — current pack + `shownEntityIds` for the current **round**; no server session table |

**Route:** `src/routes/_app/player.tsx` validates search params (`categoryId` \| `topicId` \| `entityId` \| `scope=all` — exactly one required) and renders `PlayerPage`.

**Query keys:** `queryKeys.player.all`, `queryKeys.player.batch(scopeKey)` in `lib/query-keys.ts`. The pack itself is session state, not a cached query.

**Backend:** `POST /api/v1/player/batch` (contracts in `packages/contracts/src/player.ts`); `POST /api/v1/player/opened` marks the first Player visit (204); Done/Skip reuse nested `PATCH …/revise` and `PATCH …/skip`.

---

### 5.7 Deferred product areas (not v1 UI)

**Statistics page** — removed from the product spec; do **not** scaffold `features/statistics/` for v1.

**Admin panel** — **Overview** and **Feedback** exist (§5.2g): `features/admin/` and the routes under `/account/admin` (`users:manage`). Users, Audit log and Maintenance are "Later" in the settings nav; the admin spec is in [ADMINISTRATION_SETTINGS.md](ADMINISTRATION_SETTINGS.md).

---

## 6. `src/components/` — shared UI

UI that is **not owned by a single feature**. Split into three subfolders with clear rules.

```
src/components/
  ui/                 # shadcn/ui — do not import features
  layout/             # route-level shells
  shared/             # promoted cross-feature components
```

### 6.1 `components/ui/`

**shadcn/ui primitives** — Button, Input, Dialog, Form, Toast, etc. Installed via CLI; treated as owned source.

| Rule | Detail |
|------|--------|
| Imports | May import `lib/utils` (`cn`) only |
| Must not import | `features/`, `stores/`, route files |
| Customization | Edit in place when product requires; do not wrap unnecessarily |

### 6.2 `components/layout/`

App-wide layout pieces used by route layouts.

```
components/layout/
  PageContainer.tsx   # max-w-[1024px] mx-auto — MVP fixed column (see WIREFRAMES.md)
  AppShell.tsx        # nav + header + outlet slot
  AuthLayout.tsx      # centered panel layout for auth routes
  SiteFooter.tsx      # footer on every page except the Player: logo and tagline, Product and Help links, version and Found a bug? pill; rendered by PageFooter in routes/__root.tsx, which leaves it out on /player
  SiteFooter.test.tsx # Vitest: What's new has no href; About links to /about; How it works links to /how-it-works, for a guest and for a signed-in user; each is plain text on its own page, as Send feedback is on its page
  FoundBugButton.tsx  # the Found a bug? pill, used by SiteFooter
  use-feedback-from.ts # hook: the from value for the feedback page (current path and search)
  MainNav.tsx         # tabs / drawer links (Home)
  PageHeader.tsx      # optional reusable page title + actions bar
```

Route files (`_app/route.tsx`, `auth/route.tsx`) compose these — they do not duplicate layout markup.

### 6.3 `components/shared/`

Components used by **two or more features** after deliberate promotion from a feature folder.

```
components/shared/
  ConfirmDialog.tsx
  EmptyState.tsx
  LoadingSpinner.tsx
  ErrorFallback.tsx
  MemoryMeter.tsx
```

**Promotion rule:** implement inside `features/<x>/components/` first. Move here only on second use. Avoid creating shared components speculatively.

---

## 7. `src/lib/` — infrastructure

App-wide modules with no product domain knowledge.

```
src/lib/
  api-client.ts       # Axios instance, interceptors, ApiError type
  query-client.ts     # QueryClient defaults (retry, staleTime)
  query-keys.ts       # centralized query key factory
  app-version.ts      # APP_VERSION: the frontend/package.json version, set at build time (Vite define __APP_VERSION__)
  utils.ts            # cn() — clsx + tailwind-merge
  auth.ts             # auth helpers: getAuthRedirect (route guard), getSafeRedirect, getApiErrorMessage, toastApiError (error toast for mutations), isUnauthorizedError
  scroll-to-section.ts # scrollToSection(id): scrolls an element of this page into view (smooth, or at once with reduced motion); false when the page has no such element
```

| Module | Responsibility |
|--------|----------------|
| `api-client.ts` | Single Axios instance; `withCredentials: true` (httpOnly cookie auth — no Bearer header); response error normalization; 401 → logout redirect |
| `query-client.ts` | Shared `QueryClient` for app bootstrap |
| `query-keys.ts` | `queryKeys.categories.all`, `queryKeys.topics.list(...)`, `queryKeys.entities.list(...)`, `queryKeys.player.*`, etc. — used by all feature `queries/` hooks |
| `utils.ts` | `cn()` and other pure helpers with no feature imports |

`lib/` must **not** import from `features/`. Features import from `lib/`.

---

## 8. `src/stores/` — client state (Zustand)

Cross-route **ephemeral** state that is not server data and not form state.

```
src/stores/
  ui.ts                 # theme, nav drawer open, transient UI flags
```

| Store | Persists? | Notes |
|-------|-----------|-------|
| `ui.ts` | Optional (`persist` for theme only) | Theme and transient UI flags |

Player pack state lives in `PlayerPage` component state ([PLAYER.md](PLAYER.md)) — no `player-session` store.

**One store file per domain.** Use selectors to limit re-renders. Stores do not call Axios — mutations run in components via Query hooks. Card constructor draft state lives in react-hook-form, not Zustand.

---

## 9. `src/hooks/` — cross-feature hooks

Only hooks consumed by **multiple features** that do not belong in `lib/`.

```
src/hooks/
  use-media-query.ts
  use-debounce.ts
```

If a hook is only used within one feature, keep it in that feature (e.g. `features/entities/hooks/use-entity-filters.ts`).

**Default:** data hooks live in `features/<domain>/queries/` (one file per hook). This folder is for non-Query hooks shared across features only.

---

## 10. Frontend entry and config files

```
frontend/
  src/
    main.tsx            # createRoot, RouterProvider, QueryClientProvider
    index.css
    vite-env.d.ts
  index.html
  components.json       # shadcn paths: @/components, @/lib/utils
  vite.config.ts        # @tanstack/router-plugin, @ alias, Tailwind, __APP_VERSION__ (from package.json version)
  tsconfig.json         # strict, paths: @/* → src/*
  eslint.config.js
  package.json
```

---

## 11. Import boundaries

Enforce mentally at first; optional ESLint `import/no-restricted-paths` later.

| From | May import |
|------|------------|
| `routes/` | `features/`, `components/`, `lib/`, `stores/` |
| `features/<a>/` | `features/<b>/` sparingly (prefer exported types from the owning feature) |
| `features/*` | `@remindme/contracts/*`, `components/`, `lib/`, `stores/`, other features' public types/api |
| `components/ui/` | `lib/utils` only |
| `components/layout/`, `shared/` | `components/ui/`, `lib/` |
| `lib/` | `@remindme/contracts/common/errors` only if needed for `ApiError`; not `features/` or `routes/` |
| `stores/` | `lib/` if needed; not `features/` |
| `packages/contracts/` | `zod` only — **must not** import `frontend/`, `backend/`, React, Express, Prisma |

### Anti-patterns

- Axios calls from components or routes — use `features/*/api.ts` + `features/*/queries/*`
- Multiple hooks in one file — split into separate files under `queries/`
- Duplicating DTO interfaces in multiple features or apps — use `@remindme/contracts`
- Hand-writing `interface Category { … }` when a contract type exists
- Global `frontend/src/types/api/` folder — colocate re-exports with the owning feature's API module
- Large page components defined inside route files
- `components/ui/` importing Zustand or Query hooks

---

## 12. Data flow (end to end)

```mermaid
sequenceDiagram
    participant Route as routes/_app/.../index.tsx
    participant Page as features/entities/EntityConstructorPage
    participant Query as features/entities/queries/use-entity.ts
    participant API as features/entities/api.ts
    participant Client as lib/api-client.ts
    participant Contracts as @remindme/contracts
    participant Backend as REST API

    Route->>Page: render
    Page->>Query: useEntity(entityId)
    Query->>API: getEntity()
    API->>Client: apiClient.get Entity with blocks
    Note over API,Contracts: Entity and EntityBlock from contracts
    Client->>Backend: HTTP
    Backend-->>Client: JSON
    Client-->>API: typed response
    API-->>Query: Entity
    Query-->>Page: cached data
```

Mutations follow the same path; on success, Query invalidates keys from `lib/query-keys.ts`.

---

## 13. Adding a new feature (checklist)

1. Add or update Zod schemas in `packages/contracts/src/<domain>.ts` (if new API surface).
2. Create `features/<name>/` with `api.ts` (+ `types.ts` re-exports if needed), `queries/` (one hook file per API operation), `schemas.ts` if forms exist.
2. Add components under `features/<name>/components/`.
3. Add route file(s) under `src/routes/` that import the page component.
4. Register query keys in `lib/query-keys.ts`.
5. Wire mutations to invalidate the narrowest keys.
6. Add Zustand store in `stores/` only if state crosses routes and is not server/form data.

---

## 14. Related documents

| Document | Covers |
|----------|--------|
| [PRODUCT.md](PRODUCT.md) | What the app does — pages, flows, business rules |
| [PLAYER.md](PLAYER.md) | How the Player deals packs, Done/Skip, and round reset |
| [WIREFRAMES.md](WIREFRAMES.md) | Page layouts and ASCII wireframes — MVP 1024px fixed width |
| [TECH_STACK.md](TECH_STACK.md) | Libraries, Query/Router/Zustand conventions, `packages/contracts` (§12), tooling |
| [ABOUT.md](ABOUT.md) | Original product notes |

---

## Changelog

| Date | Change |
|------|--------|
| 2026-06-29 | Initial architecture document — Pattern 3 hybrid layout, colocated API types |
| 2026-06-29 | Repo root layout (`src/` at root); frontend-only — no in-repo backend |
| 2026-06-29 | One Query/Mutation hook per file under `features/*/queries/` |
| 2026-07-13 | Monorepo layout: `frontend/` + `backend/` + `packages/contracts` (`@remindme/contracts`) |
| 2026-07-13 | Align with PRODUCT: remove templates feature; add topics; card constructor model; defer revision/statistics |
| 2026-07-13 | Add `features/media/`; nested REST paths; defer admin UI; fix cookie-auth wording in `lib/` |
| 2026-07-13 | Adopt TipTap for Card constructor Text blocks |
| 2026-07-13 | Adopt `@uiw/react-codemirror` for Card constructor Code blocks (JavaScript + TypeScript) |
| 2026-07-13 | Image blocks: custom `ImageBlockEditor` — file picker + drag-drop; preview with remove |
| 2026-08-18 | Player batched client session: `POST /player/batch`, pack progress, continue modal, round reset |
| 2026-07-13 | Add `features/player/` and `/player` route; Play button on list rows; replace deferred-revision language |
| 2026-10-18 | Home `/` is the public landing page; login is a dialog opened from the header (legacy `?login=true`, now `?auth=login`); category list moved to `/categories`; add `features/home/` |
| 2026-12-19 | i18next: `src/i18n/` locales (`uk` default, `en`) with typed keys; add `features/language/` (header switcher); account language saved with `PATCH /auth/me/settings` |
| 2026-12-20 | Add `features/feedback/` (Send feedback page, `/feedback`) and the admin Feedback section (`features/admin/`, `/account/admin/feedback`); shared `AppFooter` in `__root`; app version from `package.json` via Vite `define` |
| 2026-12-31 | Card rows show `MemoryChip` and the "Revised {when}" meta line (`utils/when.ts`); category and topic rows show `components/shared/MemoryMeter.tsx`; Home state C shows `MemoryBar` in `TreeCard` instead of `LibraryStats`; the Player's Done/Skip mark `stats.library` stale without a refetch; `completion` is gone in favour of `memory` counts |
| 2026-12-31 | Guest Home: split hero with `ExampleCard`, three steps in `HowItWorks` (pictures per language, `assets/onboarding/step-N.<lang>.png`), the sign-up block `GuestCallToAction.tsx`, and the footer `components/layout/SiteFooter.tsx`, which `PageFooter` in `__root.tsx` shows to guests on `/` (every other page keeps `AppFooter`); `FoundBugButton.tsx` and `use-feedback-from.ts` move out of `AppFooter.tsx`; `lib/scroll-to-section.ts` for links to a part of the same page |
| 2026-12-31 | Footer on every page except the Player: `PageFooter` in `__root.tsx` renders `SiteFooter.tsx` everywhere but `/player`, and `AppFooter.tsx` is removed. For a signed-in user **How it works** has no `href`; on `/feedback` **Send feedback** is plain text |
| 2026-12-31 | Add `/about` (`routes/about.tsx`, `features/about/`): the public About page for guests and signed-in users, with the **See how it works** button (no handler, on purpose) and **Log in** for guests only; `locales/{en,uk}/about.json`; `about-*` theme tokens in `index.css`; `/about` in `PUBLIC_PATHNAMES`; the footer **About** link points there (plain text on that page) |
| 2026-12-31 | Add the 404 page (`features/not-found/`, §5.2i): `notFoundComponent` in `routes/__root.tsx` shows `NotFoundPage` for any address no route matches, to guests and signed-in users alike; the root `beforeLoad` throws `notFound()` after the user is fetched and before the auth redirect, so a guest is no longer sent to sign in for such an address; `notFoundMode: 'root'` in `main.tsx`; `not-found-*` tokens in `index.css`; `locales/{en,uk}/notFound.json` |
| 2026-12-31 | Add `/how-it-works` (`routes/how-it-works.tsx`, `features/how-it-works/`, §5.2j): the public How it works page for guests and signed-in users, with five HTML pictures and a closing block; `locales/{en,uk}/howItWorks.json`; `how-*` theme tokens in `index.css`; `/how-it-works` in `PUBLIC_PATHNAMES`. The footer's **How it works** link opens it for both; `SiteFooter` no longer reads the current user or calls `scrollToSection` |

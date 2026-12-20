# Administration settings

The admin-only area of **Account settings**. It is listed under an **Administration** group in the settings nav and visible only to users with the `users:manage` permission (the `admin` role).

Design: *RemindMe Home* artifact → board **Account settings · Administrator (MVP)** (`AdminSettings.dc.html`); later steps on **Administration · after MVP (steps 2–4)**. Candidate metrics: [METRICS.md → Admin Overview metrics](METRICS.md#admin-overview-metrics-for-the-future).

| Section | Status |
|---------|--------|
| Overview | Task 72 |
| Users | Later |
| Feedback | Done (task 88): `/account/admin/feedback` |
| Audit log | Later |
| Maintenance | Later |

---

## Overview

### Plan (task 72)

Tiles follow the design board: 4 tiles in one row, with the two charts side by side below them. The 8-tile layout in [METRICS.md](METRICS.md#suggested-overview-layout-8-tiles-two-rows) stays a list of candidates. "This week" means the last 7 days (today and the 6 days before), and "active" means *has a `user_daily_activity` row that day* (used the Player). No last-login data exists, so someone who only edits content is not counted.

**Backend**

- Contract `packages/contracts/src/admin.ts` (`./admin` export): `adminOverviewResponseSchema`.
- Module `backend/src/modules/admin/`: `GET /api/v1/admin/overview`, behind `auth` + `requirePermission('users:manage')`. One endpoint returns everything the section shows; the aggregate queries run in parallel. No server cache or rate limit, which is fine for a few admins; add a cache if the tables grow large.
- "Today" is the admin's local day from the `X-Timezone` header (`resolveActivityDate`), like the Home activity endpoints. `activity_date` is each user's own local day, so a user far ahead of the admin can have a row dated "tomorrow" in the admin's zone. It is left out until that day, so the charts' "today" point can be slightly off.

Response:

| Field | How to calculate |
|-------|------------------|
| `generatedAt` | ISO time the numbers were computed |
| `today` | admin's local day, `YYYY-MM-DD` |
| `registeredUsers` | `COUNT(*)` in `users` where `is_active = true` (deactivated accounts left out; unverified ones counted) |
| `activeThisWeek` | `{ count, share }`: `COUNT(DISTINCT user_id)` in `user_daily_activity` over the last 7 days, active users only (so the share never exceeds 100%); `share` = count ÷ `registeredUsers` (0–1) |
| `newThisWeek` | active users (`is_active = true`) with `created_at` within the last 7 days |
| `notVerified` | active users (`is_active = true`) with `email_verified_at IS NULL` |
| `entitiesTotal` | `COUNT(*)` in `entities` |
| `entitiesNewThisWeek` | cards with `created_at` within the last 7 days |
| `dailyActiveUsers` | 30 rows `{ date, users }`, today and the 29 days before, oldest first, zero-filled |
| `playerTime` | 30 rows `{ date, seconds }` (`SUM(player_seconds)`), zero-filled, plus `totalSeconds` (30 days) and `averageSecondsPerActiveUser` = `SUM(player_seconds) / COUNT(DISTINCT user_id)` over the last 7 days |

**Frontend**

- Route `/account/admin` (Administration › Overview), redirects users without `users:manage` to `/account`. Breadcrumb: Home › Account settings › Administration. It is its own route with the same nav, so personal and admin sections do not load together; later admin sections can become `/account/admin/<section>`.
- Settings nav: an **Administration** group (admins only) with Overview and Feedback (unread badge) as links, and Users, Audit log, Maintenance as "Later".
- `features/admin/`: `api.ts`, `queries/use-admin-overview.ts` (`staleTime` 5 min, key `queryKeys.admin.overview`), `components/AdminOverviewCard.tsx` and chart components.
- Panel header: title, subtitle "Today, 7 Dec 2026 · updated 10:42", and a **Refresh** icon button in the top-right corner that calls `refetch()`; it spins and is disabled while fetching.
- Tiles, one row of 4 from 1024px (2 × 2 below): Registered users (+N this week) · Active in last 7 days (N% of users) · Not verified yet (Resend from Users) · Cards total (+N this week).
- Charts side by side in one row from 1024px (stacked below).
- **Daily active users**: shadcn `BarChart` (recharts), last 30 days.
- **Time in Player · all users**: shadcn `AreaChart` with `type='monotone'` (rounded line); above it "N min · average per active user, last 7 days"; footer "6 Nov · Total, last 30 days: 312 h · Today".

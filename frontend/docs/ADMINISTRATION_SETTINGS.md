# Administration settings

The admin-only area of **Account settings**. It is listed under an **Administration** group in the settings nav and visible only to users with the `users:manage` permission (the `admin` role).

Design: *RemindMe Home* artifact → board **Account settings · Administrator (MVP)** (`AdminSettings.dc.html`); later steps on **Administration · after MVP (steps 2–4)**. Candidate metrics: [METRICS.md → Admin Overview metrics](METRICS.md#admin-overview-metrics-for-the-future).

| Section | Status |
|---------|--------|
| Overview | Task 70 |
| Users | Later |
| Feedback | Later |
| Audit log | Later |
| Maintenance | Later |

---

## Overview

### Plan (task 70)

Tiles follow the *Suggested Overview layout* in [METRICS.md](METRICS.md#suggested-overview-layout-8-tiles-two-rows) (8 tiles, two rows), not the design's 4 tiles. Definitions come from the tables in that section. "This week" means the last 7 days (today and the 6 days before), "this month" means the current calendar month, and "active" means *has a `user_daily_activity` row that day* (used the Player).

**Backend**

- Contract `packages/contracts/src/admin.ts` (`./admin` export): `adminOverviewResponseSchema`.
- Module `backend/src/modules/admin/`: `GET /api/v1/admin/overview`, behind `auth` + `requirePermission('users:manage')`. One endpoint returns everything the section shows; the aggregate queries run in parallel.
- "Today" is the admin's local day from the `X-Timezone` header (`resolveActivityDate`), like the Home activity endpoints.

Response:

| Field | How to calculate |
|-------|------------------|
| `generatedAt` | ISO time the numbers were computed |
| `today` | admin's local day, `YYYY-MM-DD` |
| `registeredUsers` | `COUNT(*)` in `users` where `is_active = true` (deactivated accounts left out; unverified ones counted) |
| `activeThisWeek` | `{ count, share }`: `COUNT(DISTINCT user_id)` in `user_daily_activity` over the last 7 days, active users only (so the share never exceeds 100%); `share` = count ÷ `registeredUsers` (0–1) |
| `newThisWeek` | active users (`is_active = true`) with `created_at` within the last 7 days |
| `neverRevised` | active users (`is_active = true`) with no row in `user_daily_activity` |
| `cardsRevisedToday` | `SUM(revised_count)` where `activity_date` = today |
| `playerSecondsToday` | `SUM(player_seconds)` where `activity_date` = today |
| `skipRateThisMonth` | `SUM(skipped_count) / SUM(revised_count + skipped_count)` for the current month; `null` when the sum is 0 |
| `imageStorageBytes` | `SUM(media_assets.byte_size)`, BigInt → number |
| `dailyActiveUsers` | 30 rows `{ date, users }`, today and the 29 days before, oldest first, zero-filled |
| `playerTime` | 30 rows `{ date, seconds }` (`SUM(player_seconds)`), zero-filled, plus `totalSeconds` (30 days) and `averageSecondsPerActiveUser` = `SUM(player_seconds) / COUNT(DISTINCT user_id)` over the last 7 days |

**Frontend**

- Route `/account/admin` (Administration › Overview), redirects users without `users:manage` to `/account`. Breadcrumb: Home › Account settings › Administration.
- Settings nav: an **Administration** group (admins only) with Overview active and Users, Feedback, Audit log, Maintenance as "Later".
- `features/admin/`: `api.ts`, `queries/use-admin-overview.ts` (`staleTime` 5 min, key `queryKeys.admin.overview`), `components/AdminOverviewCard.tsx` and chart components.
- Card header: title, subtitle "Today, 7 Dec 2026 · updated 10:42", and a **Refresh** icon button in the top-right corner that calls `refetch()`; it spins and is disabled while fetching.
- Tiles, two rows of 4 (styled like the design's tiles):
  - Row 1 (growth and activation): Registered users · Active this week (N% of users) · New this week (+N) · Never revised.
  - Row 2 (engagement, quality, cost): Cards revised today · Time in Player today · Skip rate (this month) · Image storage (KB/MB/GB).
- **Daily active users**: shadcn `BarChart` (recharts), last 30 days.
- **Time in Player · all users**: shadcn `AreaChart` with `type='monotone'` (rounded line); above it "N min · average per active user, last 7 days"; footer "6 Nov · Total, last 30 days: 312 h · Today".

### Questions and gaps

Resolved from [METRICS.md → Admin Overview metrics](METRICS.md#admin-overview-metrics-for-the-future):

1. ~~What "active" means~~: used the Player that day (has a `user_daily_activity` row). No last-login data exists; someone who only edits content is not counted.
2. ~~"Average session per active user"~~: `SUM(player_seconds) / COUNT(DISTINCT user_id)` over the last 7 days.
3. ~~Which tiles~~: the 8-tile layout above. *Not verified* and *Deactivated* move to the Users table filter tabs, so the design's "Not verified yet · Resend from Users" tile is dropped, and the design's *Entities total* tile is dropped too.
4. ~~"This week" / "this month"~~: last 7 days / current calendar month.

Resolved with the user:

6. ~~Registered users~~: only activated accounts (`is_active = true`). Deactivated accounts are left out of *Registered users*, *New this week*, *Never revised* and the *Active this week* share; unverified accounts still count.

Still open (defaults in **bold**):

5. **"Total this month" in the Time in Player footer.** The design says *Total this month* while the chart covers the last 30 days. **Default: total over the same 30 days, labelled "Total, last 30 days".**
7. **Mixed timezones.** `activity_date` is each user's own local day; the window and "today" use the admin's local day. Users far ahead of the admin can have a row dated "tomorrow" in the admin's zone; it is left out until that day, and "today" tiles can be slightly off. **Accepted.**
8. **Refresh cost.** Refresh bypasses the 5-minute `staleTime`, with no server cache or rate limit. Fine for a few admins; add a cache if the tables grow large.
9. **Where Overview lives.** **Default: its own route `/account/admin` with the same nav,** so personal and admin sections do not load together. Later admin sections can become `/account/admin/<section>`.
10. **Design drift.** The design board shows 4 tiles; the build follows METRICS' 8. **Update the design board** to match, or keep it as is.

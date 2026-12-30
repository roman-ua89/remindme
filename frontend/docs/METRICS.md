# RemindMe — User Metrics & Progress Tracking

Reference document for metrics that help users track revision progress and stay engaged with the product. Use this when designing analytics, UI surfaces, and backend event logging.

Related docs: [PRODUCT.md](PRODUCT.md), [DATABASE.md](DATABASE.md).

---

## Goals

Metrics should answer three user questions:

1. **Am I keeping my knowledge fresh?**
2. **What should I revise next?**
3. **Am I actually using this regularly?**

RemindMe is a **revision** tool (not a learning platform). Metrics should reinforce the core loop — organize content → revise in the Player → Done/Skip updates counters — without feeling like a gamified leaderboard.

---

## What the app already tracks

| Data | Status |
|------|--------|
| `revisedCount` per card | Stored in DB; no longer shown (the card row shows the memory state) |
| `skippedCount` per card | Stored in DB; **not shown in UI** |
| Memory state per card | `entities.memory_state` (new / learning / memorized) and `next_on` (the day the card is due again), saved with each answer; shown as the memory chip on card rows and in the Home bar (see [Card states on Home](#card-states-on-home)) |
| Daily activity | `user_daily_activity`: revised, skipped and recalled per user per local day; shown as the **Daily activity** stacked bar chart on Home (month view) |
| Time in Player | `user_daily_activity.player_seconds` per local day; live timer in the Player header vs a daily goal (15/30/60 min, default 30), and the **Revision time** area chart on Home (month view). See [PLAYER.md](PLAYER.md#71-daily-timer) |
| Score (drops and level) | Worked out on each `GET /activity/score` request as the sum of `user_daily_activity.recalled_count` over all days: 1 drop per card recalled (at most one per card per local day), levels open at 0, 1, 10, 30, 70 and 150 drops, sun = `ceil(level / 2)`. Nothing decays. Not stored; shown on the Home tree panel (see [PRODUCT.md §3.3](PRODUCT.md)) |
| Memory counts | `memory` (included cards per state: new / learning / memorized) on `GET /categories`, `GET /categories/:categoryId/topics` and `GET /stats/library`, hidden cards left out; shown as the **memory meter** on category and topic rows and as the Home bar. It replaces the old round-progress percentage ([first-impression-research.md §5.2](../../docs/first-impression-research.md)) |
| Library totals | Categories / topics / cards counted live by `GET /stats/library`, plus `includedEntitiesCount` (cards not hidden); shown as **Your library** on Home once the user has ever created a card, until the Player has been opened (cached 1 day, invalidated by create/delete, by card or topic visibility changes, and by Done/Skip without a refetch) |
| Session history / event log | **None** — Player session queue is client-side only |
| Global aggregates | Only the daily rollup above; otherwise card-level counters |
| Statistics page | **Removed** from product spec (see PRODUCT.md changelog) |

Player scheduling already favors cards that are new, forgotten or due in scope (see [PLAYER.md](PLAYER.md) §5). Metrics about coverage and balance align naturally with this behavior.

---

## Tier 1 — High value, mostly from existing data

These need little or no new backend work.

### 1. Coverage & balance (per category / topic)

| Metric | Why it helps |
|--------|----------------|
| **Revised at least once** — e.g. `12/18 cards revised` | Clear progress; empty states feel less discouraging |
| **Never revised** — count at `revisedCount = 0` | Direct "start here" nudge |
| **Behind the pack** — cards due now (`next_on` on or before today) in scope | Matches Player scheduling; tells users what the app will prioritize |
| **Most revised / least revised** card in a topic | Surfaces neglected vs well-maintained items |

### 2. Done vs skip signal

`skippedCount` is stored but not surfaced. Useful interpretations:

| Metric | Meaning for the user |
|--------|----------------------|
| **Skip ratio** per card: `skipped / (revised + skipped)` | High skips → "this one needs more attention" |
| **Frequently skipped** cards in a topic | Actionable list, not shame |

- Low skips + high revised → "well maintained"

### 3. Per-card progress (enhance current UI)

Instead of only `3 revised`, consider:

- **Relative depth**: "3 revisions · topic avg 5"
- **Last revised** (needs `lastRevisedAt` — see Tier 2)
- **Status badge**: Never revised / In progress / Well revised (simple thresholds)

---

## Tier 2 — Retention & habit (needs lightweight event logging)

To encourage **not stopping**, add **time-bound** and **session-level** data. Lifetime counters alone cannot answer "when did I last revise?" or "how often do I come back?"

### 4. Activity streaks

| Metric | Retention effect |
|--------|------------------|
| **Current streak** — consecutive days with ≥1 Done | Strong habit hook |
| **Longest streak** | Personal best without competition |
| **This week** — sessions or cards revised | Short horizon, less pressure than "all time" |

**Design note:** Keep streaks forgiving — an "active day" = any Done, not finishing a full category session.

### 5. Session metrics

Persist simple session records (`player_session_start`, `player_session_complete`, `player_stop`):

| Metric | Why |
|--------|-----|
| **Sessions completed** (vs started) | Shows follow-through |
| **Cards per session** (done + skip) | "You revised 7 items today" — instant win |
| **Session completion rate** | Many Stop clicks → sessions may feel too long |
| **Scope breakdown** — category vs topic vs single card vs all cards | Shows how people use the product |

**Post-session summary** (lightweight completion panel on `/player`, not a full Statistics page):

> Session complete · 6 done · 2 skipped · 12 min

### 6. Recency / freshness

Add `lastRevisedAt` (and optionally `lastSkippedAt`) on cards:

| Metric | Use |
|--------|-----|
| **Not revised in 14/30 days** | "Getting stale" nudge |
| **Last active** per category | "English — 3 days ago" on Categories |
| **Freshness score** — % revised in last N days | Better than lifetime count alone |

---

## Tier 3 — Content & engagement (secondary)

### 7. Library health

| Metric | Purpose |
|--------|---------|
| Total categories / topics / cards | Sense of investment in the product |
| **New but never revised** — created recently, `revisedCount = 0` | "You added 4 cards this week — revise them" |
| **Excluded cards** count | Visibility into what's out of rotation |

### 8. Constructor engagement (optional)

| Metric | Purpose |
|--------|---------|
| Cards edited after creation | Users curating knowledge = stickiness |
| Block types used | Product insight; lower priority for user-facing UI |

---

## Where to show metrics (without a heavy Statistics page)

The global Statistics page was removed from the product spec. Metrics work better **in context**:

| Surface | Metrics |
|---------|---------|
| **Home** | Streak, "revise today", categories not touched in N days |
| **Category / topic rows** | `X/Y revised`, never-revised count, optional mini progress bar |
| **Card rows** | `revisedCount`, last revised, skip hint if high |
| **Before Play** | "This session: ~N cards due or new" |
| **Player completion** | Done / skip / duration — one screen, then Home |

Avoid a dense dashboard early; contextual nudges usually beat charts for a personal revision app.

```mermaid
flowchart LR
    Home["Home — streak, last active, stale categories"]
    Cat["Category — coverage bar, never revised"]
    Topic["Topic — behind-the-pack count"]
    Card["Card row — revised + last revised"]
    PlayerEnd["Player completion — session summary"]
```

---

## Metrics that encourage without feeling manipulative

### Do emphasize

- Personal progress ("you revised 40 cards this month")
- Actionable next steps ("5 never revised in TypeScript")
- Consistency over perfection (streaks, weekly totals)
- Completion moments (session summary)

### Be careful with

- Leaderboards / social comparison — out of scope and wrong tone
- Punitive streak loss — soft messaging ("start a new streak") works better
- Raw time-on-app — doesn't map to revision quality
- Too many numbers on every row — noise kills motivation

---

## Suggested MVP set

If implementing metrics incrementally, start with:

1. **Category/topic coverage** — `X/Y revised`, never-revised count
2. **`lastRevisedAt`** on cards
3. **Session log** — start, complete, done/skip counts
4. **Weekly activity** + **current streak**
5. **Post-session summary** on Player completion
6. **Surface skip ratio** for cards with enough history

This set gives progress tracking, habit reinforcement, and clear "what next?" — aligned with Done/Skip and due-date scheduling.

---

## Data model additions

| Today | To unlock |
|-------|-----------|
| `revisedCount`, `skippedCount` | Coverage, balance, skip ratio |
| `createdAt` / `updatedAt` | Rough recency (weaker than explicit last-revised) |
| — | `lastRevisedAt` / `lastSkippedAt` on `entities` |
| — | `revision_events` or `player_sessions` table |
| `user_daily_activity` (per-day revised/skipped/recalled) | Streaks, "this week" totals, daily chart (implemented) |

### Suggested trackable events (not persisted today)

| Event | Notes |
|-------|-------|
| `player_session_start` | scope: categoryId / topicId / entityId / all |
| `player_session_complete` | cards shown, done vs skip counts, duration |
| `player_stop` | early exit; no counter change for current card |
| `entity_done` | maps to `revisedCount + 1` |
| `entity_skip` | maps to `skippedCount + 1` |

Include scope metadata (`categoryId`, `topicId`, `entityId`, `scope=all`, session size, position in queue) for analytics and UI.

---

## Onboarding funnel (for the future)

> **Status: for the future.** Not planned work. It comes from the first-run tips ([docs/onboarding-ideas.md](../../docs/onboarding-ideas.md), part 2): where do new users stop on the way from sign-up to their first Player session?

**From existing tables, no tracking needed.** Each stage is one SQL count, so it could become an Admin Overview tile or a small funnel:

| Stage | How to calculate |
|-------|------------------|
| Registered | `COUNT(*)` in `users` |
| Created a category | users with ≥1 row in `categories` |
| Added a topic | users with ≥1 topic (join via category) |
| Created a card | users with ≥1 card (join via topic → category) |
| Opened the Player | users with ≥1 row in `user_daily_activity` where `player_seconds > 0` |

Limit it to users who signed up in the last 30 days to see how the tips work for new accounts.

**Needs event logging (not persisted today):**

| Event | Notes |
|-------|-------|
| `onboarding_tip_dismissed` | which tip (1 / 2 / 3), on which page, current step; shows whether "Got it" is pressed before the user finishes |
| `onboarding_step_reached` | step 1–3 with a timestamp; time between steps, not only whether they were reached |

The app has no analytics or event log today (see "Session history / event log" above), so these need the same new event store as the Tier 2 session metrics.

---

## Card states on Home

> **Status: shipped in step 7 of the plan.** The states are stored on `entities` (`memory_state`, with `next_on`), saved with each answer, and shown on the card rows and in the Home bar. Rules, data and design: [docs/first-impression-research.md](../../docs/first-impression-research.md) (§5 and §9).

Once the Player has been opened, Home shows how many of a logged-in user's cards are in each state (before that, the library counts):

| Metric | Example | How to calculate |
|--------|---------|------------------|
| New (Нові) | 12 | cards that were never answered |
| Learning (Вчу) | 43 | cards answered, but not yet memorized |
| Memorized (Закріплено) | 32 | cards recalled over at least 7 days with no "Not yet" in between |

Count the user's included cards by `entities.memory_state` (`memory` in `GET /stats/library`). Cards hidden from the Player are not counted.

---

## Admin Overview metrics (for the future)

> **Status: for the future.** Candidates only. The Overview built in task 72 ([ADMINISTRATION_SETTINGS.md](ADMINISTRATION_SETTINGS.md)) shows the design's 4 tiles: *Registered users*, *Active in last 7 days*, *Not verified yet* and *Cards total*; the rest stay ideas for **Account settings → Administration → Overview**.

All of these come from existing tables. Each is one SQL aggregate, so no new tracking or event logging is needed.

"Active" means *used the Player that day*, i.e. has a `user_daily_activity` row. There is no last-login column; a real "last seen" would need a new field and is out of scope here.

### Users (`users`, `user_daily_activity`)

| Metric | Example | How to calculate |
|--------|---------|------------------|
| Active today | 41 | `COUNT(*)` in `user_daily_activity` where `activity_date` = today |
| Active this week | 138 · 64% | `COUNT(DISTINCT user_id)` over the last 7 days (and ÷ registered users) |
| New this week | +9 | `users.created_at` within the last 7 days |
| Never revised | 23 | users with no row in `user_daily_activity` (signed up, never used the Player) |
| Not verified | 11 | `users.email_verified_at IS NULL` |
| Deactivated | 3 | `users.is_active = false` |

### Revision (`user_daily_activity`)

| Metric | Example | How to calculate |
|--------|---------|------------------|
| Cards revised today | 1 280 | `SUM(revised_count)` for today |
| Cards revised this month | 24 900 | `SUM(revised_count)` for the current month |
| Skip rate | 12% | `SUM(skipped_count) / SUM(revised_count + skipped_count)` this month. A rising rate can mean cards are too hard or poorly built |
| Time in Player today | 31 h | `SUM(player_seconds)` for today |
| Average session per active user | 18 min | `SUM(player_seconds) / COUNT(DISTINCT user_id)` over the last 7 days |

### Content (`categories`, `topics`, `entities`, `entity_blocks`)

| Metric | Example | How to calculate |
|--------|---------|------------------|
| Cards total | 18 640 | `COUNT(*)` in `entities` |
| Cards created this week | +612 | `entities.created_at` within the last 7 days |
| Average cards per user | 87 | cards ÷ users with at least one card (join via topic → category) |
| Marked "Needs edit" / "To remove" | 140 / 52 | `entities.marker` = 1 / 2 |
| Hidden from Player | 4% | share of cards with `visibility = excluded` |

### Storage (`media_assets`)

| Metric | Example | How to calculate |
|--------|---------|------------------|
| Image storage | 2.1 GB | `SUM(byte_size)` |
| Images uploaded this week | 96 | `media_assets.created_at` within the last 7 days |

### Suggested Overview layout (8 tiles, two rows)

1. **Row 1:** Registered users · Active this week · New this week · Never revised (growth and activation).
2. **Row 2:** Cards revised today · Time in Player today · Skip rate · Image storage (engagement, quality and cost).

*Not verified* and *Deactivated* fit better as counts on the Users table filter tabs than as Overview tiles.

---

## Summary

The strongest metrics for RemindMe are:

- **Coverage** — how much of your library you've touched
- **Balance** — what's lagging behind its due date
- **Recency** — what's going stale
- **Consistency** — streaks, weekly totals, session summaries

Lifetime counters alone aren't enough for retention — users need to see *when* they last revised and *what to do next*.

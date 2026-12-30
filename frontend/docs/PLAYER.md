# RemindMe — Player

How the **Player** works: a client-held session of shuffled packs of up to 3 full cards, picked by due date and newness within the scope.

Product behavior is summarized in [PRODUCT.md §3.5](PRODUCT.md). This document is the implementation-level explanation.

**Related docs:** [PRODUCT.md](PRODUCT.md) · [WIREFRAMES.md](WIREFRAMES.md) §8 · [ARCHITECTURE.md](ARCHITECTURE.md) §5.6 · [DATABASE.md](DATABASE.md) · [TECH_STACK.md](TECH_STACK.md)

---

## 1. What the Player is

The Player (`/player`) is where the user revises information they already added. It shows **one card at a time** as a read-only preview (title + constructor blocks). On a recall card the blocks stay hidden until the answer is shown (§4).

**Done** and **Skip** both advance to the next card. They only differ by which counter they increment:

| Action | Database | Navigation |
|--------|----------|------------|
| **Done** | `revised_count + 1`; if it is the card's first answer of the local day, also `user_daily_activity.recalled_count + 1` (one drop), and `memory_state` and `next_on` are set from the length of the series | Next item in the current pack |
| **Skip** | `skipped_count + 1`; no drop; ends the card's series of **I remember** answers; `memory_state` = `learning`, `next_on` = the next day | Next item in the current pack |
| **Stop** | No change for the current card | Internal `returnTo` if set; else Home (`/`) for `all`, else `/categories` |

There is **no server session table**. The frontend holds the current pack and the ids shown in the current **round**.

---

## 2. How to think about it

Think of the Player as dealing cards in **packs of 3**: a new card when there is one, then the cards that are forgotten or due.

1. Open Player with a **scope**: a category, topic or single card from a Play button, or `all` (Home’s **Revise my cards**).
2. Ask the backend for a pack: up to 3 **full cards** that are still eligible and not already shown this round, picked in the order of §5 and then shuffled.
3. Show `queue[0]` from memory. The next card is already in `queue[1]` — no extra fetch while playing.
4. Done or Skip mutates that card, then drops it from the queue.
5. When the pack is empty → **Pack finished** dialog: two numbers (**I remember**, **Not yet**) and, when at least one card was **Not yet**, the line “Not yet” cards come back tomorrow. Then **Stop for today** or **Next pack**.
6. If a pack request returns nothing because every eligible id was already shown → **round reset** (clear shown ids and deal again). If it is still empty, the scope has zero eligible cards.

**Not yet** (Skip) does **not** raise `revised_count`: the card is due tomorrow, and it **re-enters** on the next round. **I remember** (Done) sets the card’s next date by the length of its series (see §5).

---

## 3. Scope and entry

`/player` requires exactly one of four search params:

| Play button on | Search param | Scope |
|----------------|--------------|--------|
| Category row (Home) | `?categoryId=` | All `included` cards in that category |
| Topic row (Category detail) | `?topicId=` | All `included` cards in that topic |
| Card row (Topic detail) | `?entityId=` | That card only (pack of 1 if eligible) |
| Home, **Revise my cards** (until the Player has been opened) | `?scope=all` | Every `included` card of the signed-in user, across all categories, in the same order as the other scopes. Own cards only, also for a user with `content:manage_any` |

Tapping a row name still opens detail. **Play** only starts the Player.

---

## 4. Batch session (client)

Hardcoded pack size: `PLAYER_BATCH_SIZE = 3` (`features/player/constants.ts`). Later this can be read from profile settings; the server already clamps the requested limit to 10.

Session state lives in `PlayerPage` (React state), not Zustand and not the database:

| Field | Meaning |
|-------|---------|
| `queue` | Remaining full cards in this pack (head is on screen) |
| `shownEntityIds` | Card ids already Done or Skipped in the **current round** |
| `batchTotal` | Pack size when the pack arrived (may be fewer than 3) |
| `completedInBatch` | How many cards in this pack were advanced (Done or Skip) |
| `rememberedInBatch` | Cards in this pack answered **I remember** (Done). The **Not yet** number is `completedInBatch` minus this |
| `status` | `loading` · `playing` · `batchComplete` · `depleted` · `error` |
| `isAnswerShown` | The answer of the card on top of the queue is open. It is `false` for every new card (see Answer and keys) |

`shownEntityIds` is **per round**, not per Player visit. A new round starts when the API returns an empty pack while shown ids are non-empty.

### Progress bar

While a pack is active, a shadcn `Progress` bar tracks **this pack only** — not lifetime counters and not the whole category/topic.

| Value | Source |
|-------|--------|
| Label | `{completedInBatch} of {batchTotal}` |
| Hint | `{queue.length} left` (includes the card on screen) |
| Bar | `(completedInBatch / batchTotal) * 100` |

After the last Done/Skip, the bar is full and the **Pack finished** dialog opens. **Next pack** resets `batchTotal`, `completedInBatch`, `rememberedInBatch`, and `queue`.

### Answer and keys

A card has two states. `isAnswerHidden(session)` decides which one is on screen: it is true when the card on top of the queue has `recallMode` on, has at least one block, and `isAnswerShown` is `false`.

| State         | When                                         | On screen                                                                                                                                                                                                           |
| ------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Answer hidden | Recall card with blocks, answer not open     | The title and `RecallPanel`: "Try to recall it first" and **Show answer**. The blocks are not rendered. **Not yet** and **I remember** are disabled, and the hint reads "The buttons work once you see the answer." |
| Whole card    | Recall switch off, no blocks, or answer open | The title and all blocks, as before. Both buttons are on. If the card was already answered today, the hint reads "You already answered this card today. It can give a new drop tomorrow." instead of the key hints                                                                                                                                                            |

- `showAnswer(session)` sets `isAnswerShown` to `true`. It runs from **Show answer** or from Space.
- `applyBatch` and `advanceAfterAction` set `isAnswerShown` back to `false`, so each new card starts hidden when it is a recall card.
- On a recall card, `PlayerPreview` renders copies of the blocks made by `openBlurredBlocks` (`utils/open-blurred-blocks.ts`): code blocks drop `blurredByDefault`, and list blocks drop `blurRightSideByDefault`. So the code and the right column show at once when the answer is open. The stored card is not changed, and non-recall cards keep their blur.
- When the answer opens, `PlayerPreview` moves focus to the wrapper of the first block (`tabIndex -1`), so the next key works on the card.

Keys (window `keydown` in `PlayerPage`):

| Key       | Answer hidden                                                                                                         | Answer open           |
| --------- | --------------------------------------------------------------------------------------------------------------------- | --------------------- |
| **Space** | Opens the answer, unless focus is on an enabled button, link or `role="button"` (there Space keeps its normal action) | Nothing               |
| **1**     | Nothing                                                                                                               | Skip (**Not yet**)    |
| **2**     | Nothing                                                                                                               | Done (**I remember**) |

Ignored with Ctrl, Cmd, Alt or Shift, on key repeat, while typing in a field, while a Done or Skip request runs, and when the session is not `playing`.

---

## 5. Backend batch

`POST /api/v1/player/batch`

**Body**

```ts
{
  scope: { type: 'category', categoryId } | { type: 'topic', topicId } | { type: 'entity', entityId } | { type: 'all' }
  excludeEntityIds: string[] // default []
  limit: number               // client sends 3; server clamps to 10
}
```

**Response**

```ts
{
  items: Array<Entity & { categoryId: string; categoryName: string; topicName: string; answeredToday: boolean }>
}
```

Each item is a full card (title + blocks) plus `categoryId` so Done/Skip can call the nested revise/skip routes without another lookup. `answeredToday` is true when the card was already answered (Done or Skip) on the local day of the request (`X-Timezone`).

**Selection**

1. Resolve ownership of the scope (category / topic / card belongs to the user). `all` has nothing to resolve: its filter in step 2 keeps the user's own cards.
2. Filter eligible rows: in scope, `visibility = included`, id not in `excludeEntityIds`.
3. Pick up to `limit` ids with `pickPack` (`backend/src/lib/player-order.ts`), which `getPlayerBatch` calls. The order is:
   - the oldest **new** card (never answered), only when `limit` is more than 1;
   - **forgotten** cards: no series and last answered on an earlier day;
   - **due** cards: `next_on` on or before today, oldest first;
   - more **new** cards;
   - the cards with the nearest `next_on`.

   Equal dates are picked at random.
4. Shuffle the picked ids.
5. Load those ids with blocks (same shape as get-card) and attach `categoryId` from the topic.

New cards still get `schedule_count` when they are created (`MIN(schedule_count)` of included cards in their topic, falling back to the category, then `0`), and Done still increments it with `revised_count`. The pack no longer reads it: only the category `completion` does, until step 7 of the plan ([first-impression-research.md §6](../../docs/first-impression-research.md)) removes both the column and `getInitialScheduleCount`. `revised_count` stays the true lifetime stat shown in the UI. On the card's first answer of the local day, if that answer is Done, `user_daily_activity.recalled_count` also goes up by one (one drop); a Done after any earlier answer that day (Done or Not yet) does not count. The same first Done, and every Not yet, also set `memory_state` and `next_on` ([DATABASE.md](DATABASE.md)), which the pack order reads.

Done and Skip reuse existing endpoints:

- `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/revise`
- `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/skip`

---

## 6. Round reset

An empty `items: []` response is not always “nothing to revise.”

| Empty response when | Meaning | Action |
|---------------------|---------|--------|
| `shownEntityIds` is non-empty | Every eligible card was shown this round | Clear `shownEntityIds`, refetch with `excludeEntityIds: []` → **new round** |
| `shownEntityIds` is already empty (open or after reset) | Zero eligible cards in scope | **Depleted** UI — Home only |

Reset runs **at most once** per continue action. A second empty response means the scope is truly empty. Database counters persist across rounds; each new pack is picked again from the eligible cards.

```mermaid
flowchart TD
  open[Open Player] --> fetch["POST /player/batch excludeIds=shownIds"]
  fetch --> empty{items length 0?}
  empty -->|yes on open| doneUI[Depleted: zero eligible in scope]
  empty -->|no| show[Show queue head from memory]
  show --> act{Done or Skip}
  act -->|Done| rev[PATCH revise]
  act -->|Skip| sk[PATCH skip]
  rev --> advance[shown += id; shift queue]
  sk --> advance
  advance --> left{queue empty?}
  left -->|no| show
  left -->|yes| modal[Pack finished dialog]
  modal -->|Next pack| fetchContinue[POST batch with shownIds]
  modal -->|Stop for today| home["Leave to returnTo, else Home (all scope) or /categories"]
  fetchContinue --> hasItems{items length 0?}
  hasItems -->|no| show
  hasItems -->|yes round complete| reset[Clear shownEntityIds]
  reset --> fetchNewRound["POST batch excludeIds=[]"]
  fetchNewRound --> stillEmpty{items length 0?}
  stillEmpty -->|yes| doneUI
  stillEmpty -->|no| show
```

---

## 7. Edge cases

| Situation | Behavior |
|-----------|----------|
| Fewer than 3 eligible cards | Return fewer; play until that short queue empties → same modal |
| Continue returns `[]` (round complete) | Clear shown ids, fetch a new round; user stays in Player |
| Continue returns `[]` twice | Depleted UI (Home only) |
| Empty scope on open | First fetch is `[]` with empty shown ids → depleted |
| 20 cards, packs until all are shown, then `[]` | Round reset; skipped cards are eligible again |
| Single-card scope | Pack of 1; continue with exclude → `[]` → reset → same card again |
| **Stop** mid-card | Leaves at once: to `returnTo`, else Home for `all`, else `/categories`; current counters unchanged |
| Batch size from profile | Not implemented — named constant + server clamp only |
| Category Play on empty live categories | Play enablement still uses demo counts in some list rows — follow-up |

---

## 7.1 Daily timer

The header shows today's time in the Player (`MM:SS`, `H:MM:SS` from 1 h) against a daily goal (`PLAYER_DAILY_GOAL_MINUTES`, 15/30/60, default 30; later a user setting). The timer turns green when the goal is reached; the Player keeps working.

- **Start value:** `GET /activity/today` → `playerSeconds` for the user's local day (`X-Timezone`). Always refetched on mount; shows `--:--` until it loads (a failed load starts from 0).
- **Counting:** wall-clock time while `/player` is mounted and the tab is visible (`document.visibilityState`); hidden time is not counted (`utils/visible-time.ts`). Uses `Date.now()` deltas. Gaps over 2 min between ticks are treated as sleep / bfcache and not counted. Player time gives no drops, so reports do not refresh the score.
- **Saving:** elapsed seconds are **added** server-side via `POST /activity/player-time` (`{ seconds: 1..300 }`) every 30 s, on unmount (Stop / navigation), and on `pagehide` (reload, tab close) using `fetch` keepalive. Worst-case loss is one interval (e.g. a browser crash). Several tabs add up instead of overwriting.
- **Midnight:** when the local day changes the timer restarts from 0; up to one interval of pre-midnight time lands on the new day.
- **Drops chip:** left of the timer, `DropsTodayChip` shows "N drops today" (`score.earnedToday`, the cards recalled today). `PlayerPage` renders it beside `PlayerTimer`, not inside it, and it stays hidden until the score has loaded. Done invalidates the activity queries, so the chip goes up by one after a drop.
- The app header (`AppHeader` → `TodayPlayerTime`) shows today's saved total with the same look (static; refetched on each page mount, invalidated when leaving the Player). Markup is shared via `PlayerTimeDisplay`. It shows only once the user has a card and has opened the Player (`isOnboardingPending` on the library stats). It is hidden while the stats load and shows if they fail to load. Today's activity is requested only when it shows.
- Home shows the history as the **Revision time** area chart (`features/activity/components/PlayerTimeChart.tsx`).

---

## 7.2 First-visit tip

The first Player visit shows **How revision works** (Tip 3, [PRODUCT.md §3.6](PRODUCT.md)). `PlayerPage` owns the show / hide state; the panel is `features/onboarding/components/PlayerTip.tsx`.

- **Read once:** on mount `PlayerPage` calls `queryClient.ensureQueryData({ queryKey: queryKeys.stats.library, queryFn: getLibraryStats })`. It answers from the cache when the stats are there and fetches them otherwise (for example when `/player` is opened directly). If `playerOpened` is `false`, the tip shows and the page writes `playerOpened: true` into the cache with `setQueryData` (which also hides Tip 2 in this tab) and sends `POST /player/opened`. A failed read shows no tip. A failed `POST` is ignored: the server flag stays `false`, so the next visit shows the tip again.
- **Held in page state:** the decision stays in `PlayerPage` state, so a later refetch (for example after the first time report) doesn't hide it. A remount, such as a scope change (the route `key`), reads the cache, which by then says `true`.
- **Only with a card on screen:** the tip renders while `session.status === 'playing'`, so it is also hidden while a pack loads, on an error, in the depleted state and under the Pack finished dialog. A first visit with no card to show still counts as opened, so the tip is never seen.
- **Hidden by "Got it"** (focus moves to **Show answer** while the answer is hidden; otherwise to **I remember**, or to the next focusable element when I remember is disabled because a request is running), or when the page is left. It never comes back, because `playerOpened` is now `true`.
- **Ring:** while the tip shows and the answer is hidden, the ring is on **Show answer** (`RecallPanel`, `isHighlighted`). Once the answer opens, the ring moves to the Not yet / I remember pair (`PlayerActions`, `isHighlighted`). A whole card gets the ring on the pair.
- **Keyboard:** the tip never takes focus, and the keys in §4 keep working while it is open. `PlayerActions` exposes **Done** through `doneButtonRef`, and `RecallPanel` exposes **Show answer** through `showAnswerRef`.

---

## 8. Frontend files

```
features/player/
  constants.ts                      # PLAYER_BATCH_SIZE = 3
  api.ts                            # fetchPlayerBatch, markEntityDone, markEntitySkip, markPlayerOpened
  types.ts                          # PlayerScope, PlayerSessionState, PlayerBatchItem
  utils/session.ts                  # queue, shown ids, round reset, progress helpers, answer state
  utils/open-blurred-blocks.ts      # recall card: code / list blur off once the answer is open
  queries/use-player-batch.ts       # fetch / refill pack
  queries/use-mark-done.ts          # revised_count + 1
  queries/use-mark-skip.ts          # skipped_count + 1
  hooks/use-player-timer.ts         # daily Player time: counts, reports to POST /activity/player-time
  utils/format-duration.ts          # MM:SS / H:MM:SS
  components/
    PlayerPage.tsx                  # session orchestration
    PlayerProgress.tsx              # pack Progress bar
    PlayerPreview.tsx               # EntityReadOnlyContent; markers on the breadcrumb row; RecallPanel until the answer opens
    PlayerActions.tsx               # Done / Skip; off while the answer is hidden
    RecallPanel.tsx                 # "Try to recall it first" panel with Show answer
    Kbd.tsx                         # key chip for Player hints
    PlayerBatchCompleteDialog.tsx   # Pack finished: two numbers, Stop for today / Next pack
    PlayerDepleted.tsx              # empty scope
    PlayButton.tsx                  # list-row entry
    PlayerTimer.tsx                 # Player header timer (owns the ticking state)
    DropsTodayChip.tsx              # "N drops today" left of the timer
    PlayerTimeDisplay.tsx           # shared timer markup: icon, time, goal, green when reached
    TodayPlayerTime.tsx             # static today's total for AppHeader

features/onboarding/components/
  PlayerTip.tsx                     # Tip 3 ("How revision works"), rendered by PlayerPage
```

Route `src/routes/_app/player.tsx` stays thin: validate search params and render `PlayerPage`.

Contracts: `packages/contracts/src/player.ts`.

Backend: `backend/src/modules/player/` (`player.routes.ts`, `player.service.ts`).

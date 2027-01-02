# RemindMe — Player

How the **Player** works: a client-held session of shuffled packs of up to 3 full cards, picked by due date and newness within the scope.

Product behavior is summarized in [PRODUCT.md §3.5](PRODUCT.md). This document is the implementation-level explanation.

**Related docs:** [PRODUCT.md](PRODUCT.md) · [DATA.md](../../backend/docs/DATA.md)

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
2. Ask the backend for a pack: up to 3 **full cards** that are still eligible and not already shown this round, picked in the order of §8 and then shuffled.
3. Show `queue[0]` from memory. The next card is already in `queue[1]` — no extra fetch while playing.
4. Done or Skip mutates that card, then drops it from the queue.
5. When the pack is empty → **Pack finished** dialog. Its content, buttons and focus are in [PRODUCT.md §3.5](PRODUCT.md#35-player).
6. If a pack request returns nothing because every eligible id was already shown → **round reset** (clear shown ids and deal again). If it is still empty, the scope has zero eligible cards.

**Not yet** (Skip) does **not** raise `revised_count`: the card is due tomorrow, and it **re-enters** on the next round. **I remember** (Done) sets the card’s next date by the length of its series (see §8).

Loading, errors and **Try again** are described in [PRODUCT.md §3.5](PRODUCT.md#35-player).

---

## 3. Scope and entry

`/player` requires exactly one of four search params:

| Play button on | Search param | Scope |
|----------------|--------------|--------|
| Category row (Categories page) | `?categoryId=` | All `included` cards in that category |
| Topic row (Category detail) | `?topicId=` | All `included` cards in that topic |
| Card row (Topic detail) | `?entityId=` | That card only (pack of 1 if eligible) |
| Home, **Revise my cards** (until the Player has been opened) | `?scope=all` | Every `included` card of the signed-in user, across all categories, in the same order as the other scopes. Own cards only, also for a user with `content:manage_any` |

Tapping a row name still opens detail. **Play** only starts the Player.

---

## 4. Batch session (client)

Hardcoded pack size: `PLAYER_BATCH_SIZE = 3` (`features/player/constants.ts`). Later this can be read from profile settings; the server already clamps the requested limit to 10.

Session state lives in `PlayerPage` (React state), not in the database:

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

While a pack is active, `PlayerProgress` shows a segmented bar, one segment per card of this pack. It tracks **this pack only** — not lifetime counters and not the whole category/topic.

| Value | Source |
|-------|--------|
| Label | `{completedInBatch} of {batchTotal}` |
| Hint | `{queue.length} left` (includes the card on screen) |
| Segments | `batchTotal` segments: done for cards answered in this pack, current for the card on screen, upcoming for the rest |

After the last Done/Skip, every segment is done and the **Pack finished** dialog opens. **Next pack** resets `batchTotal`, `completedInBatch`, `rememberedInBatch`, and `queue`.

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
- Changing the marker (Needs edit / To remove) in the preview saves at once and does not move on to the next card.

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
3. Pick up to `limit` ids with `pickPack` (`backend/src/lib/player-order.ts`), which `getPlayerBatch` calls. The order is in [§8](#8-card-states).
4. Shuffle the picked ids.
5. Load those ids with blocks (same shape as get-card) and attach `categoryId` from the topic.

What Done and Skip write is in [DATA.md §5](../../backend/docs/DATA.md#5-card-answers-done-and-skip).

Done and Skip reuse existing endpoints:

- `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/revise`
- `PATCH /api/v1/categories/:categoryId/topics/:topicId/entities/:entityId/skip`

---

## 6. Round reset

An empty `items: []` response is not always “nothing to revise.”

| Empty response when | Meaning | Action |
|---------------------|---------|--------|
| `shownEntityIds` is non-empty | Every eligible card was shown this round | Clear `shownEntityIds`, refetch with `excludeEntityIds: []` → **new round** |
| `shownEntityIds` is already empty (open or after reset) | Zero eligible cards in scope | **Depleted** UI |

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
| Continue returns `[]` twice | Depleted UI |
| Empty scope on open | First fetch is `[]` with empty shown ids → depleted |
| 20 cards, packs until all are shown, then `[]` | Round reset; skipped cards are eligible again |
| Single-card scope | Pack of 1; continue with exclude → `[]` → reset → same card again |
| **Stop** mid-card | Leaves at once: to `returnTo`, else Home for `all`, else `/categories`; current counters unchanged |
| Batch size from profile | Not implemented — named constant + server clamp only |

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

## 8. Card states

Every card has a state that shows how well the user remembers it. Only an answer changes the state, never time.

| State | Meaning |
|-------|---------|
| **New** | Never answered. |
| **Learning** | Answered, but not yet remembered for 7 days. Also the state after **Not yet**. |
| **Memorized** | Recalled over a series of at least 7 days: from its first **I remember** to the latest one, with no **Not yet** in between. |

Only three changes exist: New → Learning on the first answer, Learning → Memorized on **I remember** when the series has reached 7 days, and Memorized → Learning on **Not yet**. The exact dates that each answer sets are in [DATA.md §5](../../backend/docs/DATA.md#5-card-answers-done-and-skip).

**Dots.** A Learning card shows the length of its series as dots: ○○○ when there is no series (the last answer was **Not yet**), ●○○ when a series has started, and ●●○ when it has lasted 3 days or more. A New card (never answered) shows no dots. At 7 days the card is Memorized, and a tick replaces the dots. Screen readers get the step as text.

**Why the length of the series counts, not the presses.** A card recalled several times within a day or two is easy to recall while it is fresh, so presses show little. A pause shows whether it is really remembered. So the series counts days, and only the first **I remember** of each local day counts: pressing it three times in a row does not memorize a card. With the first answer on day 1, a card can be Memorized on day 8 at the earliest. Two **I remember** answers at least 7 days apart are enough when no **Not yet** came between them.

**Why a break changes nothing.** Time alone does not show that a card was forgotten; only an answer does. Otherwise a user who returns after a long break would lose their progress without a single wrong answer. Memorized cards are still checked: after a break their dates have passed, so they are due. Among the due cards, the earliest date comes first, whatever the state.

**Why 30 days.** A Memorized card comes back 30 days after its latest **I remember**, and the pause does not grow with each answer. The number was chosen, not measured.

**Pack order.** A pack has up to 3 cards, fewer when fewer are eligible. Cards already shown in the current round are left out (§6). The places are filled in this order:

1. **The oldest new card**, by creation date. Only when the pack has room for more than one card. *Why:* new cards keep entering the pack while older cards are due. The price is slower coverage: part of each pack goes to revision, so new cards come up more slowly.
2. **Forgotten cards:** no series, and the last answer was **Not yet** on an earlier day; earliest date first. *Why:* the **Pack finished** dialog says that "Not yet" cards come back tomorrow, and this group is what makes that true.
3. **Due cards:** the date is today or earlier; earliest date first. *Why:* the date is the schedule. A memorized card that was not checked during a break is due too.
4. **More new cards**, oldest first. *Why:* fills the pack when nothing is due, so new cards still come up.
5. **The cards with the nearest date**, from the rest: learning and memorized cards whose date is still ahead. *Why:* the Player always has something to show.

Equal dates are picked at random, and the pack is shuffled before it is shown. A single included card opened with its own ▶ is always shown, whatever its date; a hidden card is never dealt.

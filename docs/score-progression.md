# Score progression

Status: **rules decided 2026-12-30.** They replace the minute-based rules of 2026-11-25, which are in git history. The reasons are in [first-impression-research.md §5.4](first-impression-research.md#54-drops-and-the-tree).

A drop is one card recalled. The total is the sum of the drops over all days, and it never goes down.

## 1. Levels

| Level | Drops needed | Stage | Sun gradation |
|-------|--------------|-------|---------------|
| 1 | 0 | Sprout | 1 |
| 2 | 1 | Seedling | 1 |
| 3 | 10 | Sapling | 2 |
| 4 | 30 | Leaves | 2 |
| 5 | 70 | Blossom | 3 |
| 6 | 150 | Apples | 3 |

`level = min(number of thresholds the total has reached, 6)`, `treeStage = level`, `sunGradation = ceil(level / 2)`.

## 2. Rules

| Rule | Decision | Why |
|------|----------|-----|
| Drop | 1 drop = one card recalled ("I remember"). | The tree grows from remembered cards, not from minutes. |
| Once per card per day | Only the first answer (Done or Skip) of the user's local day counts. A card gives at most one drop a day, and a card skipped first gives none that day. | When the cards run out, the Player starts the round again. With 3 cards, 150 presses in a row would reach the apple tree in one evening. |
| "Not yet" | Never takes a drop away and ends the series (clears `recalled_since`). It counts as the day's answer, so the card can give its next drop the next day. | Otherwise the tree would reward pressing "I remember" dishonestly. |
| Daily limit | None. More drops come from more cards. | The way to grow the tree is to make and recall more cards. |
| Decay | None. Idle days take nothing away, and the tree never shrinks. | A long break does not take a memorized card away, so it does not take a drop away either. |
| Player time | Time in the Player gives no drops. | Minutes do not show that a card was remembered. |
| Total | Sum of `recalled_count` over all days in `user_daily_activity`. There is no launch date. | There is no decay to compute, so nothing is stored and nothing can go out of sync. |
| Existing trees | The migration sets `recalled_count` of past days to `revised_count`. | Nobody who has revised cards starts from zero. |

`GET /activity/score` returns `totalDrops`, `level`, `treeStage`, `sunGradation` and `earnedToday` (today's drops, on the local day from `X-Timezone`).

## 3. Code

- `packages/contracts/src/score.ts`: `LEVEL_DROPS`, `MAX_LEVEL`, `levelForDrops()`, `scoreResponseSchema`.
- `backend/src/lib/score.ts`: `computeScore(totalDrops, earnedToday)`, a pure function.
- `backend/src/modules/activity/activity.service.ts`: `getScore()`, the sum over all days and today's row.
- `backend/src/modules/entities/entities.service.ts`: `reviseEntity()` claims the card for the day and counts the drop; `skipEntity()` ends the series. `loadEntitiesWithCategory()` sets `answeredToday` for `POST /player/batch`.
- `backend/src/lib/daily-activity.ts`: `recordRecalledCard()` and `isAnsweredOnDay()`.
- `backend/prisma/migrations/20261230190000_recalled_cards/`: the new columns and the backfill.
- `frontend/src/features/score/get-tree-stage.ts`: the tree stage for a total.

# Score progression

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

The first recalled card grows the sprout, so a new user sees a result at once. The last stages take one to seven weeks at a steady pace, so growth follows a habit and more cards, not more presses. Days to each stage at a pace of 3 or 10 recalled cards a day (design estimate, counted from the first day):

| Stage | 3 cards a day | 10 cards a day |
|-------|---------------|----------------|
| Seedling | Day 1 | Day 1 |
| Sapling | Day 4 | Day 1 |
| Leaves | Day 10 | Day 3 |
| Blossom | Day 24 | Day 7 |
| Apples | Day 50 | Day 15 |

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

`GET /activity/score` returns `totalDrops`, `level`, `treeStage`, `sunGradation` and `earnedToday` (today's drops, on the local day from `X-Timezone`).

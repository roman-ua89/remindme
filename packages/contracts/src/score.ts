import { z } from 'zod'

/** Highest level; the tree stage stops here too. */
export const MAX_LEVEL = 6

/**
 * Drops that open each level: level n starts at `LEVEL_DROPS[n - 1]` drops, so level 1 needs none. One drop is one card recalled.
 */
export const LEVEL_DROPS = [0, 1, 10, 30, 70, 150] as const

/** Level for a drop total: how many of `LEVEL_DROPS` the total has reached, capped at `MAX_LEVEL`. Pure. */
export function levelForDrops(totalDrops: number): number {
  return Math.min(LEVEL_DROPS.filter((threshold) => totalDrops >= threshold).length, MAX_LEVEL)
}

/** The logged-in user's score, derived from the cards recalled on every request. */
export const scoreResponseSchema = z.object({
  /** Cards recalled, summed over all days; never decreases. */
  totalDrops: z.number().int().min(0),
  /** `levelForDrops(totalDrops)`, from 1 to `MAX_LEVEL`. */
  level: z.number().int().min(1).max(MAX_LEVEL),
  /** Tree illustration stage; equal to `level`. */
  treeStage: z.number().int().min(1).max(MAX_LEVEL),
  /** Sun gradation, `ceil(level / 2)`. */
  sunGradation: z.number().int().min(1).max(3),
  /** Cards recalled on the user's local day (`X-Timezone`); no maximum. */
  earnedToday: z.number().int().min(0),
})

export type ScoreResponse = z.infer<typeof scoreResponseSchema>

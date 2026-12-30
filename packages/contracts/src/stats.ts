import { z } from 'zod'

import { memoryCountsSchema } from './entities.js'

/**
 * Totals for the current user's library (Home "Your library").
 * entitiesCount counts cards of both visibilities; memory counts only the included ones by state, and
 * includedEntitiesCount is their sum.
 */
export const libraryStatsResponseSchema = z.object({
  categoriesCount: z.number().int(),
  topicsCount: z.number().int(),
  entitiesCount: z.number().int(),
  includedEntitiesCount: z.number().int(),
  memory: memoryCountsSchema,
  firstEntityCreated: z.boolean(),
  playerOpened: z.boolean(),
})

export type LibraryStatsResponse = z.infer<typeof libraryStatsResponseSchema>

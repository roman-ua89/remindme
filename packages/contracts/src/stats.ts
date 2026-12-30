import { z } from 'zod'

/**
 * Totals for the current user's library (Home "Your library").
 * entitiesCount counts cards of both visibilities; includedEntitiesCount counts only the included ones.
 */
export const libraryStatsResponseSchema = z.object({
  categoriesCount: z.number().int(),
  topicsCount: z.number().int(),
  entitiesCount: z.number().int(),
  includedEntitiesCount: z.number().int(),
  firstEntityCreated: z.boolean(),
  playerOpened: z.boolean(),
})

export type LibraryStatsResponse = z.infer<typeof libraryStatsResponseSchema>

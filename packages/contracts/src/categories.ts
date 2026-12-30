import { z } from 'zod'

import { paginatedResponseSchema } from './common/pagination.js'
import { entityMarkerSchema, memoryCountsSchema } from './entities.js'

export const categorySchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  topicCount: z.number().int().nonnegative(),
  entityCount: z.number().int().nonnegative(),
  /** Included cards per memory state, hidden cards left out */
  memory: memoryCountsSchema,
  /** Distinct markers across the category's cards, ascending */
  markers: z.array(entityMarkerSchema),
  /** True when at least one of the category's cards is excluded */
  hasExcludedEntities: z.boolean(),
})

export const createCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
})

export const updateCategorySchema = z.object({
  name: z.string().trim().min(1).max(100),
})

export const categoryIdParamsSchema = z.object({
  categoryId: z.string().uuid(),
})

export const categoryListPageSchema = paginatedResponseSchema(categorySchema)

export type Category = z.infer<typeof categorySchema>
export type CreateCategoryInput = z.infer<typeof createCategorySchema>
export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>
export type CategoryIdParams = z.infer<typeof categoryIdParamsSchema>
export type CategoryListPage = z.infer<typeof categoryListPageSchema>

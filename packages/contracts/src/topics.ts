import { z } from 'zod'

import { categoryIdParamsSchema } from './categories.js'
import { paginatedResponseSchema } from './common/pagination.js'
import { entityMarkerSchema, entityVisibilitySchema, memoryCountsSchema } from './entities.js'

export const topicSchema = z.object({
  id: z.string().uuid(),
  name: z.string(),
  categoryId: z.string().uuid(),
  entityCount: z.number().int().nonnegative(),
  /** Included cards per memory state, hidden cards left out */
  memory: memoryCountsSchema,
  /** Distinct markers across the topic's cards, ascending */
  markers: z.array(entityMarkerSchema),
  /** 'excluded' only when the topic has cards and all of them are excluded; otherwise 'included' */
  visibility: entityVisibilitySchema,
  /** True when at least one of the topic's cards is excluded */
  hasExcludedEntities: z.boolean(),
})

export const createTopicSchema = z.object({
  name: z.string().trim().min(1).max(100),
})

export const updateTopicSchema = z.object({
  name: z.string().trim().min(1).max(100),
})

export const setTopicVisibilitySchema = z.object({
  visibility: entityVisibilitySchema,
})

export const topicIdParamsSchema = categoryIdParamsSchema.extend({
  topicId: z.string().uuid(),
})

export const topicListPageSchema = paginatedResponseSchema(topicSchema)

export type Topic = z.infer<typeof topicSchema>
export type CreateTopicInput = z.infer<typeof createTopicSchema>
export type UpdateTopicInput = z.infer<typeof updateTopicSchema>
export type SetTopicVisibilityInput = z.infer<typeof setTopicVisibilitySchema>
export type TopicIdParams = z.infer<typeof topicIdParamsSchema>
export type TopicListPage = z.infer<typeof topicListPageSchema>

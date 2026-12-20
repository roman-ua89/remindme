import { z } from 'zod'

import { emailSchema, languageSchema } from './auth.js'
import { paginatedResponseSchema } from './common/pagination.js'

export const FEEDBACK_TITLE_MIN_LENGTH = 3
export const FEEDBACK_TITLE_MAX_LENGTH = 80
export const FEEDBACK_MESSAGE_MIN_LENGTH = 5
export const FEEDBACK_MESSAGE_MAX_LENGTH = 2000

/**
 * Whether a Send button is unlocked: the subject and the message each reach their minimum length once trimmed. Used by the
 * Send feedback page and by the admin reply form. The guest email is checked on submit, not here.
 */
export const canSendFeedback = (title: string, message: string) =>
  title.trim().length >= FEEDBACK_TITLE_MIN_LENGTH && message.trim().length >= FEEDBACK_MESSAGE_MIN_LENGTH

/** Idea, Bug or Other: the type the sender picks on the Send feedback page. */
export const feedbackTypeSchema = z.enum(['idea', 'bug', 'other'], 'Choose a feedback type')

export type FeedbackType = z.infer<typeof feedbackTypeSchema>

/**
 * Body of `POST /api/v1/feedback` (guest or signed in). A guest must send `email`; for a signed-in user the server takes
 * the account email and ignores `email`. The page, app version, browser and screen size are kept for type `bug` only.
 */
export const createFeedbackSchema = z.object({
  type: feedbackTypeSchema,
  title: z
    .string()
    .trim()
    .min(1, 'Subject is required')
    .min(FEEDBACK_TITLE_MIN_LENGTH, 'Subject must be at least 3 characters')
    .max(FEEDBACK_TITLE_MAX_LENGTH, 'Subject must be 80 characters or less'),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .min(FEEDBACK_MESSAGE_MIN_LENGTH, 'Message must be at least 5 characters')
    .max(FEEDBACK_MESSAGE_MAX_LENGTH, 'Message must be 2000 characters or less'),
  email: emailSchema.optional(),
  /** The page language when the message was sent. Missing means DEFAULT_LANGUAGE. */
  language: languageSchema.optional(),
  /** The page the user came from. */
  page: z.string().trim().max(500).optional(),
  appVersion: z.string().trim().max(50).optional(),
  /** The browser's user agent string. */
  userAgent: z.string().trim().max(500).optional(),
  /** Screen size as `WIDTHxHEIGHT`, e.g. `1440x900`. */
  screenSize: z.string().trim().max(20).optional(),
})

export const createFeedbackResponseSchema = z.object({
  id: z.string().uuid(),
})

export const feedbackIdParamsSchema = z.object({
  id: z.string().uuid(),
})

/**
 * Admin list filters (`users:manage`). `type` narrows to one type, `unread=true` to unread messages. Newest first,
 * 5 per page by default.
 */
export const adminFeedbackListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(5),
  type: feedbackTypeSchema.optional(),
  unread: z.stringbool().optional(),
})

/** The reply the admin sent, stored on the message. */
export const feedbackReplySchema = z.object({
  title: z.string(),
  message: z.string(),
  repliedAt: z.iso.datetime(),
})

/** One message as the admin sees it: the list rows and the opened message. */
export const adminFeedbackSchema = z.object({
  id: z.string().uuid(),
  type: feedbackTypeSchema,
  title: z.string(),
  message: z.string(),
  /** The address the reply goes to: the account email, or the one a guest typed. */
  email: z.string(),
  /** The page language when the message was sent; the reply email is written in it. */
  language: languageSchema,
  /** The sender's account, null for a guest or once the account is deleted. */
  userId: z.string().uuid().nullable(),
  /** Attached for Bug messages only; null for Idea and Other. */
  page: z.string().nullable(),
  appVersion: z.string().nullable(),
  userAgent: z.string().nullable(),
  screenSize: z.string().nullable(),
  /** Null while unread. */
  readAt: z.iso.datetime().nullable(),
  createdAt: z.iso.datetime(),
  /** Null until the admin replies; a message is answered once. */
  reply: feedbackReplySchema.nullable(),
})

/** Admin list (`GET /api/v1/admin/feedback`). `counts` covers the whole inbox, whatever the filters. */
export const adminFeedbackListResponseSchema = paginatedResponseSchema(adminFeedbackSchema).extend({
  counts: z.object({
    all: z.number().int().nonnegative(),
    unread: z.number().int().nonnegative(),
  }),
})

/** Body of `PATCH /api/v1/admin/feedback/:id/read`. */
export const setFeedbackReadSchema = z.object({
  read: z.boolean(),
})

/** Body of `POST /api/v1/admin/feedback/:id/reply`. The title is prefilled `Re: <subject>` in the form. */
export const replyToFeedbackSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, 'Title is required')
    .min(FEEDBACK_TITLE_MIN_LENGTH, 'Title must be at least 3 characters')
    .max(FEEDBACK_TITLE_MAX_LENGTH, 'Title must be 80 characters or less'),
  message: z
    .string()
    .trim()
    .min(1, 'Message is required')
    .min(FEEDBACK_MESSAGE_MIN_LENGTH, 'Message must be at least 5 characters')
    .max(FEEDBACK_MESSAGE_MAX_LENGTH, 'Message must be 2000 characters or less'),
})

export type CreateFeedbackInput = z.infer<typeof createFeedbackSchema>
export type CreateFeedbackResponse = z.infer<typeof createFeedbackResponseSchema>
export type FeedbackIdParams = z.infer<typeof feedbackIdParamsSchema>
export type AdminFeedbackListQuery = z.infer<typeof adminFeedbackListQuerySchema>
export type FeedbackReply = z.infer<typeof feedbackReplySchema>
export type AdminFeedback = z.infer<typeof adminFeedbackSchema>
export type AdminFeedbackListResponse = z.infer<typeof adminFeedbackListResponseSchema>
export type SetFeedbackReadInput = z.infer<typeof setFeedbackReadSchema>
export type ReplyToFeedbackInput = z.infer<typeof replyToFeedbackSchema>

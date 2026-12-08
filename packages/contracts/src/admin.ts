import { z } from 'zod'

/** Users active over the last 7 days, and their share of registered users. */
export const adminOverviewActiveThisWeekSchema = z.object({
  /** Distinct active users (used the Player) in the last 7 days. */
  count: z.number().int().nonnegative(),
  /** `count` ÷ `registeredUsers`, `0`–`1`. */
  share: z.number().min(0).max(1),
})

/** One bar of the Daily active users chart. */
export const adminOverviewDailyActiveUserSchema = z.object({
  /** Admin's local calendar day, `YYYY-MM-DD`. */
  date: z.string(),
  /** Users with any `user_daily_activity` row that day. */
  users: z.number().int().nonnegative(),
})

/** One point of the Time in Player chart. */
export const adminOverviewPlayerTimeDaySchema = z.object({
  /** Admin's local calendar day, `YYYY-MM-DD`. */
  date: z.string(),
  /** Player seconds summed over all users that day. */
  seconds: z.number().int().nonnegative(),
})

/** Time in Player for all users. */
export const adminOverviewPlayerTimeSchema = z.object({
  /** Last 30 days, oldest first, zero-filled. */
  days: z.array(adminOverviewPlayerTimeDaySchema),
  /** Player seconds summed over the last 30 days. */
  totalSeconds: z.number().int().nonnegative(),
  /** Player seconds over the last 7 days ÷ distinct active users in that span. */
  averageSecondsPerActiveUser: z.number().nonnegative(),
})

/** Admin Overview (`GET /api/v1/admin/overview`, `users:manage`). Day windows follow the admin's local day from `X-Timezone`. */
export const adminOverviewResponseSchema = z.object({
  /** ISO time the numbers were computed. */
  generatedAt: z.iso.datetime(),
  /** Admin's local calendar day, `YYYY-MM-DD`. */
  today: z.string(),
  /** Accounts with `is_active = true`; unverified accounts are included. */
  registeredUsers: z.number().int().nonnegative(),
  /** Users active in the last 7 days, with their share of `registeredUsers`. */
  activeThisWeek: adminOverviewActiveThisWeekSchema,
  /** Active accounts created in the last 7 days. */
  newThisWeek: z.number().int().nonnegative(),
  /** Active accounts whose email is not verified yet (`emailVerifiedAt` is null). */
  notVerified: z.number().int().nonnegative(),
  /** All entities, whatever their owner. */
  entitiesTotal: z.number().int().nonnegative(),
  /** Entities created in the last 7 days. */
  entitiesNewThisWeek: z.number().int().nonnegative(),
  /** Last 30 days, oldest first, zero-filled. */
  dailyActiveUsers: z.array(adminOverviewDailyActiveUserSchema),
  /** Time in Player for all users. */
  playerTime: adminOverviewPlayerTimeSchema,
})

export type AdminOverviewActiveThisWeek = z.infer<typeof adminOverviewActiveThisWeekSchema>
export type AdminOverviewDailyActiveUser = z.infer<typeof adminOverviewDailyActiveUserSchema>
export type AdminOverviewPlayerTimeDay = z.infer<typeof adminOverviewPlayerTimeDaySchema>
export type AdminOverviewPlayerTime = z.infer<typeof adminOverviewPlayerTimeSchema>
export type AdminOverviewResponse = z.infer<typeof adminOverviewResponseSchema>

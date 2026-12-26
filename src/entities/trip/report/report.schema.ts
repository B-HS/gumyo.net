import { z } from 'zod'
import { savedRowSchema } from '@entities/trip/trip/trip.schema'
import { REPORT_STATUSES } from '@shared/trip/constants/community'

export const handledReportSchema = savedRowSchema.extend({ status: z.enum(REPORT_STATUSES) })

/** `postId` is the post whose pages may have changed. It is `null` when nothing was hidden or brought back. */
export const appliedReportSchema = handledReportSchema.extend({ postId: z.string().nullable() })

export const judgedUserSchema = z.object({ userId: z.string() })

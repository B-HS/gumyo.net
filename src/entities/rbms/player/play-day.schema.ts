import { z } from 'zod'
import { countSchema } from '@shared/api/api-envelope'

/** What a player played on one day. */
export const playDaySchema = z.object({ date: z.string(), plays: countSchema, play_ms: countSchema })

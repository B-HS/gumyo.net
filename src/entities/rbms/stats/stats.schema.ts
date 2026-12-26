import { z } from 'zod'
import { countSchema } from '@shared/api/api-envelope'

export const statsSummarySchema = z.object({ charts: countSchema, players: countSchema, scores: countSchema })

export type StatsSummary = z.infer<typeof statsSummarySchema>

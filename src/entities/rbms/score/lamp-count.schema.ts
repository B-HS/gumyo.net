import { z } from 'zod'
import { assistGradeSchema, clearLampSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

/** How many charts have one lamp. */
export const lampCountSchema = z.object({ clear: clearLampSchema, assist_grade: assistGradeSchema, count: countSchema })

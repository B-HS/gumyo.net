import { z } from 'zod'
import { countSchema } from '@shared/api/api-envelope'
import { ASSIST_GRADES, CLEAR_LAMPS } from '@shared/rbms/constants/clear-lamp'

const GAUGE_TYPES = ['AssistEasy', 'Easy', 'Normal', 'Hard', 'ExHard', 'Hazard', 'Class', 'ExClass', 'ExHardClass'] as const

export const clearLampSchema = z.enum(CLEAR_LAMPS)

export const assistGradeSchema = z.literal(ASSIST_GRADES)

export const gaugeTypeSchema = z.enum(GAUGE_TYPES)

export const extraSchema = z.record(z.string(), z.unknown())

export const playerIdSchema = z.object({ id: z.string() })

export const judgeBreakdownSchema = z.object({
    pgreat: countSchema,
    great: countSchema,
    good: countSchema,
    bad: countSchema,
    poor: countSchema,
    miss: countSchema,
    fast: countSchema,
    slow: countSchema,
    combobreak: countSchema,
    epg: countSchema,
    lpg: countSchema,
    egr: countSchema,
    lgr: countSchema,
    egd: countSchema,
    lgd: countSchema,
    ebd: countSchema,
    lbd: countSchema,
    epr: countSchema,
    lpr: countSchema,
    ems: countSchema,
    lms: countSchema,
    avgjudge: z.number().int(),
    empty_poor: countSchema,
})

export const scoreRecordSchema = z.object({
    player: playerIdSchema,
    player_name: z.string(),
    clear: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: countSchema,
    max_combo: countSchema,
    minbp: countSchema,
    rank: z.number().int().nullable(),
    played_at: countSchema,
    lntype: z.number().int(),
    option: z.number().int(),
    total_notes: z.number().int(),
    judge: judgeBreakdownSchema.nullable(),
    extra: extraSchema,
})

export type JudgeBreakdown = z.infer<typeof judgeBreakdownSchema>
export type ScoreRecord = z.infer<typeof scoreRecordSchema>

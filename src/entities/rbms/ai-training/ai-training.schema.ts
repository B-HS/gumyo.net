import { z } from 'zod'

export const AI_TRAINING_AUTO_FOCUS = 'auto'
export const AI_TRAINING_DEFAULT_INTENSITY = 'push' satisfies AiTrainingIntensity
export const AI_TRAINING_PLAYS_SHOWN = 50
export const AI_TRAINING_RANDOM_OFF = 'Off'

export const AI_TRAINING_CORRECTION_FIELDS = [
    'focus_key',
    'kind',
    'base_bpm',
    'bpm_ratio',
    'weight',
    'measures',
    'target_nps',
    'chord_size',
    'scratch_ratio',
    'ln_ratio',
    'level',
    'chord_fill',
] as const

export const AI_TRAINING_ERROR_CODE = {
    LIMIT: 'TRAINING_CHART_LIMIT',
    FOLDER_UNAVAILABLE: 'TRAINING_FOLDER_UNAVAILABLE',
    NOT_FOUND: 'TRAINING_CHART_NOT_FOUND',
} as const

const TRAINING_CHART_ID_PATTERN = /^tc_[0-9a-f]{32}$/

export const AI_TRAINING_PATTERN_KINDS = [
    'stream',
    'chord_stream',
    'trill',
    'stair',
    'jack',
    'chord_jack',
    'scratch_solo',
    'scratch_mixed',
    'scratch_run',
    'ln_hold',
    'ln_release',
    'burst',
    'rest',
] as const

export const AI_TRAINING_LANE_HINTS = ['all', 'left', 'right', 'center', 'wide', 'adjacent'] as const

export const AI_TRAINING_INTENSITIES = ['build', 'push', 'over'] as const

const trainingTargetSchema = z.object({
    value: z.number(),
    unit: z.string(),
    notes: z.number().int(),
    charts: z.number().int(),
    evidence: z.string(),
})

const trainingChartSummarySchema = z.object({
    id: z.string(),
    sha256: z.string(),
    title: z.string(),
    created_at: z.number().int(),
    focus_keys: z.array(z.string()),
    kinds: z.array(z.string()),
    note_count: z.number().int(),
    bpm: z.number().int(),
    play_level: z.number().int(),
    length_ms: z.number().int(),
    download_url: z.string(),
    plays: z.number().int(),
    best_ex_ratio: z.number().nullable(),
    last_played_at: z.number().int().nullable(),
})

export const trainingChartListSchema = z.object({
    charts: z.array(trainingChartSummarySchema),
    used: z.number().int(),
    limit: z.number().int(),
    can_create: z.boolean(),
    needs_key: z.boolean(),
})

const trainingPlaySectionSchema = z.object({
    index: z.number().int(),
    ex_ratio: z.number().nullable(),
    bp: z.number().int(),
    mean_err_ms: z.number().nullable(),
    fast: z.number().int(),
    slow: z.number().int(),
})

const trainingPlaySchema = z.object({
    score_id: z.string(),
    played_at: z.number().int(),
    clear: z.number().int(),
    ex_score: z.number().int(),
    ex_ratio: z.number().nullable(),
    bp: z.number().int(),
    random: z.string(),
    sections: z.array(trainingPlaySectionSchema).nullable(),
})

const trainingBeforeAfterSchema = z.object({
    focus_key: z.string(),
    unit: z.string(),
    before: trainingTargetSchema,
    after: trainingTargetSchema.extend({ plays: z.number().int() }).nullable(),
    delta: z.number().nullable(),
})

const trainingCorrectionSchema = z.object({
    section: z.number().int().nullable(),
    field: z.string(),
    from: z.union([z.string(), z.number()]).nullable(),
    to: z.union([z.string(), z.number()]).nullable(),
})

export const trainingChartDetailSchema = trainingChartSummarySchema.omit({ plays: true }).extend({
    play_count: z.number().int(),
    description: z.string(),
    advice: z.string(),
    sections: z.array(
        z.object({
            index: z.number().int(),
            focus_key: z.string(),
            kind: z.enum(AI_TRAINING_PATTERN_KINDS),
            from_ms: z.number().int(),
            to_ms: z.number().int(),
            target_nps: z.number(),
            actual_nps: z.number(),
            actual_rps: z.number().nullable(),
            lane_hint: z.enum(AI_TRAINING_LANE_HINTS),
            intent: z.string(),
        }),
    ),
    corrections: z.array(trainingCorrectionSchema),
    plays: z.array(trainingPlaySchema),
    before_after: z.array(trainingBeforeAfterSchema),
})

export const trainingRemovalSchema = z.object({
    removes: z.object({ training_chart: z.number().int(), folder_items: z.number().int() }),
    keeps: z.object({
        chart_pattern: z.number().int(),
        scores: z.number().int(),
        traces: z.number().int(),
        replays: z.number().int(),
    }),
})

export const trainingRemovedSchema = trainingRemovalSchema.extend({ removed: z.literal(true) })

export type AiTrainingPatternKind = (typeof AI_TRAINING_PATTERN_KINDS)[number]
export type AiTrainingLaneHint = (typeof AI_TRAINING_LANE_HINTS)[number]
export type AiTrainingIntensity = (typeof AI_TRAINING_INTENSITIES)[number]
export type AiTrainingChart = z.infer<typeof trainingChartSummarySchema>
export type AiTrainingChartList = z.infer<typeof trainingChartListSchema>
export type AiTrainingPlay = z.infer<typeof trainingPlaySchema>
export type AiTrainingBeforeAfter = z.infer<typeof trainingBeforeAfterSchema>
export type AiTrainingChartDetail = z.infer<typeof trainingChartDetailSchema>
export type AiTrainingRemoval = z.infer<typeof trainingRemovalSchema>
export type AiTrainingInput = { focus_key: string; intensity: AiTrainingIntensity }
type AiTrainingCorrectionField = (typeof AI_TRAINING_CORRECTION_FIELDS)[number]

export const isAiTrainingPatternKind = (kind: string): kind is AiTrainingPatternKind => AI_TRAINING_PATTERN_KINDS.some((known) => known === kind)

export const isAiTrainingCorrectionField = (field: string): field is AiTrainingCorrectionField =>
    AI_TRAINING_CORRECTION_FIELDS.some((known) => known === field)

export const isAiTrainingChartId = (value: string) => TRAINING_CHART_ID_PATTERN.test(value)

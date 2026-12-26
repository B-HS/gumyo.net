import { z } from 'zod'
import { extraSchema, gaugeTypeSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

const replayEventSchema = z.object({ t_us: z.number().int(), lane: countSchema, press: z.boolean() })

export const replaySchema = z.object({
    api_version: z.number().int(),
    id: z.string(),
    format: z.string(),
    chart: z.object({ md5: z.string(), sha256: z.string() }),
    score_id: z.string().nullable(),
    mode: z.string(),
    random: z.string(),
    random_p2: z.string().nullable(),
    seed: z.number(),
    lntype: z.number().int(),
    offset_ms: z.number().int(),
    judge_rate: z.number().int(),
    scratch_auto: z.boolean(),
    constant: z.boolean(),
    gauge: gaugeTypeSchema,
    client_build_sha256: z.string().nullable(),
    events: z.array(replayEventSchema),
    event_count: countSchema,
    duration_us: countSchema,
    size: countSchema,
    extra: extraSchema,
})

export type ReplayEvent = z.infer<typeof replayEventSchema>
export type Replay = z.infer<typeof replaySchema>

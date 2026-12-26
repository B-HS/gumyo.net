import { z } from 'zod'
import { extraSchema, scoreRecordSchema } from '@entities/rbms/score/score.schema'
import { countSchema } from '@shared/api/api-envelope'

export const CHART_SEARCH_SORTS = ['title', 'level', 'notes', 'recent'] as const

export const chartMetaSchema = z.object({
    md5: z.string(),
    sha256: z.string(),
    title: z.string(),
    subtitle: z.string(),
    genre: z.string(),
    artist: z.string(),
    subartist: z.string(),
    level: z.number().int().nullable(),
    total: z.number().nullable(),
    mode: z.string(),
    lntype: z.number().int(),
    judge: z.number().int(),
    minbpm: z.number().int(),
    maxbpm: z.number().int(),
    notes: z.number().int(),
    has_ln: z.boolean(),
    has_cn: z.boolean(),
    has_hcn: z.boolean(),
    has_mine: z.boolean(),
    has_random: z.boolean(),
    has_stop: z.boolean(),
    url: z.string().nullable(),
    appendurl: z.string().nullable(),
    extra: extraSchema,
})

/** Where a difficulty table lists a chart. `level_index` is the place of the level among those that the page of the table shows. */
const chartTableListingSchema = z.object({
    table_id: z.string(),
    name: z.string(),
    symbol: z.string(),
    level: z.string(),
    level_index: countSchema,
})

export const chartLeaderboardSchema = z.object({
    chart: chartMetaSchema.nullable(),
    ranking: z.array(scoreRecordSchema),
    tables: z.array(chartTableListingSchema),
})

export type ChartMeta = z.infer<typeof chartMetaSchema>
export type ChartTableListing = z.infer<typeof chartTableListingSchema>
export type ChartLeaderboard = z.infer<typeof chartLeaderboardSchema>
export type ChartLeaderboardParams = { include_scratch_auto: boolean }
export type ChartSearchSort = (typeof CHART_SEARCH_SORTS)[number]
export type ChartSearchParams = { q?: string; mode?: string; level?: number; sort?: ChartSearchSort; page: number; limit: number }

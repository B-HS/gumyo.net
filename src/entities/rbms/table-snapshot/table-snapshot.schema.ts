import { z } from 'zod'
import { assistGradeSchema, clearLampSchema } from '@entities/rbms/score/score.schema'

const TABLE_ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/

const tableSnapshotEntrySchema = z.object({
    md5: z.string(),
    level: z.string(),
    title: z.string(),
    artist: z.string(),
    url: z.string(),
    url_diff: z.string(),
    name_diff: z.string(),
})

const tableSnapshotSourceSchema = z.object({
    name: z.string(),
    maker: z.string(),
    page_url: z.string(),
    fetched_at: z.number().int(),
    checked_at: z.number().int(),
    data_sha256: z.string(),
})

export const tableSnapshotSummarySchema = z.object({
    id: z.string(),
    name: z.string(),
    symbol: z.string(),
    entry_count: z.number().int(),
    level_count: z.number().int(),
    last_update: z.string(),
    levels: z.array(z.object({ level: z.string(), count: z.number().int() })),
    standard_paths: z.object({ page: z.string(), header: z.string(), data: z.string() }),
    source: tableSnapshotSourceSchema.nullable(),
})

export const tableSnapshotSchema = z.object({
    table: tableSnapshotSummarySchema,
    levels: z.array(z.object({ level: z.string(), entries: z.array(tableSnapshotEntrySchema) })),
})

const tableSnapshotRecordSchema = z.object({
    clear: clearLampSchema,
    assist_grade: assistGradeSchema,
    ex_score: z.number().int(),
    minbp: z.number().int(),
    max_combo: z.number().int(),
    total_notes: z.number().int(),
    played_at: z.number().int(),
    scratch_auto: z.boolean(),
})

export const tableSnapshotRecordsSchema = z.object({
    table_id: z.string(),
    records: z.record(z.string(), tableSnapshotRecordSchema),
})

export type TableSnapshotEntry = z.infer<typeof tableSnapshotEntrySchema>
export type TableSnapshotSummary = z.infer<typeof tableSnapshotSummarySchema>
export type TableSnapshot = z.infer<typeof tableSnapshotSchema>
export type TableSnapshotLevel = TableSnapshot['levels'][number]
export type TableSnapshotRecord = z.infer<typeof tableSnapshotRecordSchema>
export type TableSnapshotRecords = z.infer<typeof tableSnapshotRecordsSchema>

export const isTableSnapshotId = (value: string) => TABLE_ID_PATTERN.test(value)

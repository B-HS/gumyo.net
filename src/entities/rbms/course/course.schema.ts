import { z } from 'zod'
import { danSystemIdSchema } from '@entities/rbms/dan/dan.schema'
import { extraSchema } from '@entities/rbms/score/score.schema'

export const courseMetaSchema = z.object({
    course_hash: z.string(),
    name: z.string(),
    lntype: z.number().int(),
    charts: z.array(z.object({ md5: z.string(), sha256: z.string() })),
    constraint: z.array(z.string()),
    trophy: z.array(z.object({ name: z.string(), scorerate: z.number(), smissrate: z.number() })),
    extra: extraSchema,
})

const COURSE_SOURCE_KINDS = ['bundled', 'table'] as const

const courseCatalogSourceSchema = z.object({
    id: z.string(),
    kind: z.enum(COURSE_SOURCE_KINDS),
    name: z.string(),
    maker: z.string(),
    page_url: z.string(),
    file_url: z.string(),
    retrieved_at: z.number().int(),
    file_sha256: z.string(),
    detail: z.record(z.string(), z.unknown()),
})

const courseCatalogDanSchema = z.object({
    system: danSystemIdSchema,
    system_name: z.string(),
    label: z.string(),
    rank: z.number().int(),
})

const courseCatalogCourseSchema = z.object({
    course_hash: z.string(),
    name: z.string(),
    stage_count: z.number().int(),
    active: z.boolean(),
    dan: courseCatalogDanSchema.nullable(),
})

const courseCatalogGroupSchema = z.object({
    id: z.string(),
    name: z.string(),
    keys: z.number().int(),
    source: courseCatalogSourceSchema,
    courses: z.array(courseCatalogCourseSchema),
})

export const courseCatalogSchema = z.object({ groups: z.array(courseCatalogGroupSchema) })

export const courseCatalogEntrySchema = z.object({
    course_hash: z.string(),
    name: z.string(),
    active: z.boolean(),
    group: z.object({ id: z.string(), name: z.string(), keys: z.number().int() }),
    source: courseCatalogSourceSchema,
    dan: courseCatalogDanSchema.nullable(),
    charts: z.array(z.object({ position: z.number().int(), md5: z.string(), sha256: z.string(), title: z.string() })),
})

const constraintSourcesSchema = z.array(z.object({ url: z.string(), retrieved_on: z.string() })).catch([])

export type CourseMeta = z.infer<typeof courseMetaSchema>
export type CourseCatalogSource = z.infer<typeof courseCatalogSourceSchema>
export type CourseCatalogDan = z.infer<typeof courseCatalogDanSchema>
export type CourseCatalogCourse = z.infer<typeof courseCatalogCourseSchema>
export type CourseCatalogGroup = z.infer<typeof courseCatalogGroupSchema>
export type CourseCatalog = z.infer<typeof courseCatalogSchema>
export type CourseCatalogEntry = z.infer<typeof courseCatalogEntrySchema>
export type CourseRankingParams = { limit: number; include_scratch_auto: boolean }

/** Where the constraints and trophies of a bundled course set were read from. Empty when the source names none. */
export const readConstraintSources = ({ detail }: Pick<CourseCatalogSource, 'detail'>) => constraintSourcesSchema.parse(detail.constraint_sources)

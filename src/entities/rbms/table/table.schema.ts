import { z } from 'zod'
import { chartHashSchema } from '@entities/rbms/chart/chart-ref.schema'
import { courseMetaSchema } from '@entities/rbms/course/course.schema'
import { extraSchema } from '@entities/rbms/score/score.schema'

const tableFolderSchema = z.object({ name: z.string(), charts: z.array(chartHashSchema) })

/** A difficulty table that an administrator registered. The four tables that come with the server are in `table-snapshot`. */
export const tableSchema = z.object({
    id: z.string(),
    name: z.string(),
    url: z.string().nullable(),
    folders: z.array(tableFolderSchema),
    courses: z.array(courseMetaSchema),
    extra: extraSchema,
})

export type TableFolder = z.infer<typeof tableFolderSchema>
export type RegisteredTable = z.infer<typeof tableSchema>

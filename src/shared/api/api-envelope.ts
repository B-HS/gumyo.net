import { z } from 'zod'
import type { ApiErrorDetails } from '@shared/api/api-error'

const RELATIVE_PATH_SEGMENTS = ['.', '..']

export const entityIdSchema = z.number().int().positive()

/** Checks a text ID before it goes into a request path. `.` and `..` are refused, because they would change the path. */
export const createPathIdSchema = (maxLength: number, message?: string) =>
    z
        .string(message)
        .min(1, message)
        .max(maxLength, message)
        .refine((value) => !RELATIVE_PATH_SEGMENTS.includes(value), message)

export const countSchema = z.number().int().nonnegative()

export const isoDateStringSchema = z.iso.datetime()

export type IsoDateString = z.infer<typeof isoDateStringSchema>

export const offsetIsoDateStringSchema = z.iso.datetime({ offset: true })

export const paginationSchema = z.object({
    page: z.number().int(),
    limit: z.number().int(),
    total: countSchema,
    totalPages: countSchema,
})

export type Pagination = z.infer<typeof paginationSchema>

export type Paginated<Item> = { data: Item[]; pagination: Pagination }

export const createApiDataSchema = <Data extends z.ZodType>(data: Data) =>
    z
        .object({ success: z.literal(true), data: z.unknown() })
        .transform((body) => body.data)
        .pipe(data)

export const createApiPageSchema = <Item extends z.ZodType>(item: Item) =>
    z
        .object({ success: z.literal(true), data: z.array(item), pagination: paginationSchema })
        .transform(({ data, pagination }) => ({ data, pagination }))

export const createSuccessBody = <Data>(data: Data) => ({ success: true as const, data })

export const createErrorBody = (code: string, message: string, details?: ApiErrorDetails) => ({
    success: false as const,
    error: { code, message, ...(details === undefined ? {} : { details }) },
})

export type ApiResponse<Data> = ReturnType<typeof createSuccessBody<Data>> | ReturnType<typeof createErrorBody>

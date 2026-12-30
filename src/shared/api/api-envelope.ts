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

/** Answer to a request that deleted something. */
export const deletedApiSchema = createApiDataSchema(z.object({ deleted: z.literal(true) }))

/** Answer to a request that changed something and has nothing else to say. */
export const updatedApiSchema = createApiDataSchema(z.object({ updated: z.literal(true) }))

/** Answer to a request that revoked a token or a key. */
export const revokedApiSchema = createApiDataSchema(z.object({ revoked: z.literal(true) }))

export const createApiPageSchema = <Item extends z.ZodType>(item: Item) =>
    z
        .object({ success: z.literal(true), data: z.array(item), pagination: paginationSchema })
        .transform(({ data, pagination }) => ({ data, pagination }))

export const createSuccessBody = <Data>(data: Data) => ({ success: true as const, data })

export const createErrorBody = (code: string, message: string, details?: ApiErrorDetails) => ({
    success: false as const,
    error: { code, message, ...(details === undefined ? {} : { details }) },
})

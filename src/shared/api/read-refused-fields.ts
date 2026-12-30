import { z } from 'zod'
import { isApiError } from '@shared/api/api-error'

const refusedFieldsSchema = z.object({ fields: z.array(z.object({ path: z.string(), reason: z.string().optional() })) })

/** Reads the fields that the hub refused, by their path in the request. It is empty when the failure names none. */
export const readRefusedFields = (error: unknown) => {
    const refused = refusedFieldsSchema.safeParse(isApiError(error) ? error.details : undefined)
    return refused.success ? refused.data.fields : []
}

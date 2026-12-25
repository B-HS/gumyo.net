import type { z } from 'zod'

/** Reads JSON kept in a cookie or browser storage. Missing, malformed and outdated values give `null`. */
export const parseStoredJson = <Schema extends z.ZodType>(value: string | null | undefined, schema: Schema) => {
    if (!value) return null

    try {
        const { data } = schema.safeParse(JSON.parse(value))
        return data ?? null
    } catch {
        return null
    }
}

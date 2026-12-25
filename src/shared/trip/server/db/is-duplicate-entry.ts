const DUPLICATE_ENTRY_CODE = 'ER_DUP_ENTRY'

/** Tells whether a query failed because a unique key already holds the value. Drizzle wraps the driver's error in `cause`. */
export const isDuplicateEntry = (error: unknown): boolean => {
    if (!(error instanceof Error)) return false
    return ('code' in error && error.code === DUPLICATE_ENTRY_CODE) || isDuplicateEntry(error.cause)
}

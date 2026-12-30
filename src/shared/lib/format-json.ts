const INDENT = 4

/** Writes a value as JSON for a person to read. A value that JSON cannot hold, such as `undefined`, becomes an empty text. */
export const formatJson = (value: unknown, indent = INDENT) => JSON.stringify(value, null, indent) ?? ''

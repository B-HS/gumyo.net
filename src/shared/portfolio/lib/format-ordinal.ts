const ORDINAL_LENGTH = 2

/** Pads a position or a count to two digits, such as `07`. */
export const formatOrdinal = (value: number) => String(value).padStart(ORDINAL_LENGTH, '0')

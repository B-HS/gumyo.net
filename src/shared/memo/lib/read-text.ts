/** An attribute of a block as text. Anything else counts as nothing. */
export const readText = (value: unknown) => (typeof value === 'string' ? value : '')

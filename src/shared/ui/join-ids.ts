/** Joins the ids that are in use for `aria-describedby` or `aria-labelledby`. Without any, the attribute is left out. */
export const joinIds = (...ids: (string | false | null | undefined)[]) => ids.filter(Boolean).join(' ') || undefined

/** Conditions of the list whose `total` is the number of connections that need a new login. */
export const REAUTH_COUNT_QUERY = { status: 'reauth_required', limit: 1 } as const

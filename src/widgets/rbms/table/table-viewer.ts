import type { SessionUser } from '@entities/rbms/auth/auth.schema'

/**
 * Whose records a table shows. A user who signed in with GitHub or Google and has no game account is `unlinked`: the server refuses to look for records.
 * `pending` is the time until the browser knows who is signed in, and `unknown` means that it could not find out.
 */
export type TableViewer = { status: 'pending' | 'unknown' | 'guest' | 'unlinked' } | { status: 'player'; userId: string }

export const toTableViewer = (user: Pick<SessionUser, 'id' | 'loginId'> | null): TableViewer => {
    if (user === null) return { status: 'guest' }
    return user.loginId === null ? { status: 'unlinked' } : { status: 'player', userId: user.id }
}

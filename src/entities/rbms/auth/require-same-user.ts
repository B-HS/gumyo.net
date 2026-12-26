import type { QueryClient } from '@tanstack/react-query'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'

/** The page was drawn for somebody who is no longer signed in. `isSignedOut` tells whether nobody is, or somebody else. */
export class ViewerChangedError extends Error {
    readonly isSignedOut: boolean

    constructor(isSignedOut: boolean) {
        super('VIEWER_CHANGED')
        this.name = 'ViewerChangedError'
        this.isSignedOut = isSignedOut
    }
}

/**
 * Reads the session again and throws `ViewerChangedError` unless `userId` is still signed in. Call it right before a change that belongs to the user on screen,
 * because another window may have signed in as somebody else since. What it reads also reaches `useIsSameViewer`.
 */
export const requireSameUser = async (queryClient: QueryClient, userId: string) => {
    const session = await queryClient.fetchQuery({ ...sessionQueryOptions(), staleTime: 0, networkMode: 'always', retry: false })
    if (session?.user.id !== userId) throw new ViewerChangedError(session === null)
}

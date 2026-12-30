import type { QueryClient } from '@tanstack/react-query'
import { sessionQueryOptions } from '@entities/rbms/auth/auth.query-options'
import { isApiError } from '@shared/api/api-error'
import { VIEWER_CHANGED_ERROR_CODE } from '@shared/constants/hub-viewer'

/** The page was drawn for somebody who is no longer signed in. `isSignedOut` tells whether nobody is, or somebody else. */
export class ViewerChangedError extends Error {
    readonly isSignedOut: boolean

    constructor(isSignedOut: boolean) {
        super(VIEWER_CHANGED_ERROR_CODE)
        this.name = 'ViewerChangedError'
        this.isSignedOut = isSignedOut
    }
}

/** Whether a change was refused because somebody else is signed in by now. The hub notices it as well when the mark of the user on screen came with the request. */
export const isViewerChanged = (error: unknown) =>
    error instanceof ViewerChangedError || (isApiError(error) && error.code === VIEWER_CHANGED_ERROR_CODE)

/**
 * Reads the session again and throws `ViewerChangedError` unless `userId` is still signed in. Call it right before a change that belongs to the user on screen,
 * because another window may have signed in as somebody else since. What it reads also reaches `useIsSameViewer`.
 */
export const requireSameUser = async (queryClient: QueryClient, userId: string) => {
    const session = await queryClient.fetchQuery({ ...sessionQueryOptions(), staleTime: 0, networkMode: 'always', retry: false })
    if (session?.user.id !== userId) throw new ViewerChangedError(session === null)
}

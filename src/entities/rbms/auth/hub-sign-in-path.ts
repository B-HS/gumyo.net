import { createSearch } from '@shared/lib/search-params'

type HubSignInOptions = {
    provider: 'github' | 'google'
    nextPath: string
    /** Goes through the provider although the visitor is signed in, for changes that need a recent sign-in. */
    isFresh?: boolean
}

/**
 * The address that begins to sign in with GitHub or Google. Open it as a document, not with the router.
 * A failure comes back to `/login` with its reason in `error`, and a user without a game account goes to `/connect` first.
 */
export const createHubSignInPath = ({ provider, nextPath, isFresh = false }: HubSignInOptions) =>
    `/api/auth/start${createSearch({ provider, next: nextPath, fresh: isFresh ? 1 : null })}`

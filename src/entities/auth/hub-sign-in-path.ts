import type { SocialProvider } from '@shared/constants/auth'
import { createSearch } from '@shared/lib/search-params'

type HubSignInOptions = {
    provider: SocialProvider
    nextPath: string
    /** Goes through the provider although the visitor is signed in, for changes that need a recent sign-in. */
    isFresh?: boolean
}

/**
 * The address that begins to sign in with GitHub or Google at a site with accounts of its own. Open it as a document, not with the router.
 * A failure comes back with its reason in `error`, to `/login` in rbms and to `nextPath` in iidx-rank. A user without an account goes to `/connect` first.
 */
export const createHubSignInPath = ({ provider, nextPath, isFresh = false }: HubSignInOptions) =>
    `/api/auth/start${createSearch({ provider, next: nextPath, fresh: isFresh ? 1 : null })}`

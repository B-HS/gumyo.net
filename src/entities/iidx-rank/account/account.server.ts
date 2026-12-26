import 'server-only'
import { headers } from 'next/headers'
import { unstable_rethrow } from 'next/navigation'
import { cache } from 'react'
import { ConnectionSchema } from '@entities/iidx-rank/account/account.dto'
import { isApiError } from '@shared/api/api-error'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { hasSessionCookie } from '@shared/api/hub-cookie'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { fetchIidxAsViewer } from '@shared/iidx-rank/api/iidx-server-request'
import { IIDX_SESSION_COOKIE_NAME } from '@shared/iidx-rank/constants/site'
import { logLoadFailure } from '@shared/iidx-rank/server/log-load-failure'

/** Reads who is signed in, once per render, also when they have not chosen an account yet. It is `null` when nobody is signed in and throws when that cannot be read. */
export const readConnection = cache(async () => {
    if (!hasSessionCookie((await headers()).get('Cookie'), IIDX_SESSION_COOKIE_NAME)) return null

    try {
        return await fetchIidxAsViewer('/account', createApiDataSchema(ConnectionSchema))
    } catch (error) {
        if (isApiError(error) && error.status === HTTP_STATUS.UNAUTHORIZED) return null
        throw error
    }
})

/**
 * Reads the user of the hub who has not chosen an account yet, for the shell. Call it only when the session has no user.
 * A failure is logged and counts as nobody. The sign-in button leads such a visitor to the same choice.
 */
export const readUnchosenHubUser = async () => {
    try {
        const connection = await readConnection()
        return connection?.account === null ? connection.hub : null
    } catch (error) {
        unstable_rethrow(error)
        logLoadFailure('계정을 고르지 않은 사용자의', error)
        return null
    }
}

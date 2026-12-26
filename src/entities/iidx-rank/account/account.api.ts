import { type AccountCredentials, ConnectionSchema, type HubIdentity, type NewPassword } from '@entities/iidx-rank/account/account.dto'
import { fetchMyProfile } from '@entities/iidx-rank/profile/profile.api'
import { ApiError } from '@shared/api/api-error'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { HTTP_STATUS } from '@shared/constants/http-status'
import { VIEWER_CHANGED_ERROR_CODE, VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'

const ACCOUNT_ENDPOINT = '/api/account'
const LINK_ENDPOINT = `${ACCOUNT_ENDPOINT}/link`

const connectionResponseSchema = createApiDataSchema(ConnectionSchema)

const requireSame = (isSame: boolean) => {
    if (!isSame) throw new ApiError(VIEWER_CHANGED_ERROR_CODE, undefined, { status: HTTP_STATUS.CONFLICT })
}

export const fetchConnection = () => clientFetch(ACCOUNT_ENDPOINT, connectionResponseSchema)

/** Throws `VIEWER_CHANGED` when the page was shown to another account than the one that is signed in now. */
const requireSameAccount = async (viewerId: string) => requireSame((await fetchMyProfile()).userId === viewerId)

/** The same for the page that comes before an account is chosen. It only knows the user of the hub. */
const requireSameHubUser = async ({ name, email }: HubIdentity) => {
    const { hub } = await fetchConnection()
    requireSame(hub?.name === name && hub.email === email)
}

export const createAccount = async (hub: HubIdentity, name: string) => {
    await requireSameHubUser(hub)
    return clientFetch(ACCOUNT_ENDPOINT, connectionResponseSchema, { method: 'POST', body: { name } })
}

export const linkAccount = async (hub: HubIdentity, credentials: AccountCredentials) => {
    await requireSameHubUser(hub)
    return clientFetch(LINK_ENDPOINT, connectionResponseSchema, { method: 'POST', body: credentials })
}

export const unlinkAccount = async (viewerId: string) => {
    await requireSameAccount(viewerId)
    return clientFetch(LINK_ENDPOINT, connectionResponseSchema, { method: 'DELETE', headers: { [VIEWER_ID_HEADER]: viewerId } })
}

export const changePassword = async (viewerId: string, input: NewPassword) => {
    await requireSameAccount(viewerId)
    return clientFetch(`${ACCOUNT_ENDPOINT}/password`, connectionResponseSchema, {
        method: 'PUT',
        body: input,
        headers: { [VIEWER_ID_HEADER]: viewerId },
    })
}

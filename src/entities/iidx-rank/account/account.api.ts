import { type AccountCredentials, ConnectionSchema, type NewPassword } from '@entities/iidx-rank/account/account.dto'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { HUB_VIEWER_HEADER } from '@shared/constants/hub-viewer'
import { VIEWER_ID_HEADER } from '@shared/iidx-rank/constants/viewer'

const ACCOUNT_ENDPOINT = '/api/account'
const LINK_ENDPOINT = `${ACCOUNT_ENDPOINT}/link`

const connectionResponseSchema = createApiDataSchema(ConnectionSchema)

/** Says whom the page was shown to. The hub answers `VIEWER_CHANGED` and changes nothing when somebody else is signed in now. */
const createHubViewerHeaders = (hubMark: string | null) => (hubMark === null ? undefined : { [HUB_VIEWER_HEADER]: hubMark })

const createOwnerHeaders = (viewerId: string, hubMark: string | null) => ({ [VIEWER_ID_HEADER]: viewerId, ...createHubViewerHeaders(hubMark) })

export const fetchConnection = () => clientFetch(ACCOUNT_ENDPOINT, connectionResponseSchema)

export const createAccount = (hubMark: string, name: string) =>
    clientFetch(ACCOUNT_ENDPOINT, connectionResponseSchema, { method: 'POST', body: { name }, headers: createHubViewerHeaders(hubMark) })

export const linkAccount = (hubMark: string, credentials: AccountCredentials) =>
    clientFetch(LINK_ENDPOINT, connectionResponseSchema, { method: 'POST', body: credentials, headers: createHubViewerHeaders(hubMark) })

export const unlinkAccount = (viewerId: string, hubMark: string) =>
    clientFetch(LINK_ENDPOINT, connectionResponseSchema, { method: 'DELETE', headers: createOwnerHeaders(viewerId, hubMark) })

export const changePassword = (viewerId: string, hubMark: string | null, input: NewPassword) =>
    clientFetch(`${ACCOUNT_ENDPOINT}/password`, connectionResponseSchema, {
        method: 'PUT',
        body: input,
        headers: createOwnerHeaders(viewerId, hubMark),
    })

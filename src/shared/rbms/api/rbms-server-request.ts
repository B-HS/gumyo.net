import 'server-only'
import { getLocale } from 'next-intl/server'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchAsViewer, fetchPublic } from '@shared/api/hub-server-fetch'
import { RBMS_LANGUAGE_HEADER, RBMS_SESSION_COOKIE_NAME } from '@shared/rbms/constants/site'

const HUB_ROOT = '/api/rbms'
const PUBLIC_TAGS = ['rbms']

const createPublicRequest =
    (revalidate: number): HubRequest =>
    (path, schema, query) =>
        fetchPublic(`${HUB_ROOT}${path}`, schema, { tags: PUBLIC_TAGS, revalidate, query })

/** Reads charts, courses and difficulty tables on the server. The result is kept for an hour. */
export const fetchRbmsCatalog = createPublicRequest(3600)

/** Reads rankings, searches, players and activity on the server. Scores reach the hub without this app, so the result is kept for a minute only. */
export const fetchRbmsRecords = createPublicRequest(60)

/** Reads a replay on the server. It can be several megabytes, so it is never kept. */
export const fetchRbmsReplay = createPublicRequest(0)

/** Reads the data of the signed-in player on the server. A stored AI answer counts as current only in the language it was made in, so the hub is told the one of the page. */
export const fetchRbmsAsViewer: HubRequest = async (path, schema, query) => {
    const locale = await getLocale()

    return fetchAsViewer(`${HUB_ROOT}${path}`, schema, query, {
        sessionCookieName: RBMS_SESSION_COOKIE_NAME,
        headers: { [RBMS_LANGUAGE_HEADER]: locale, 'Accept-Language': locale },
    })
}

import { z } from 'zod'
import { appBuildSchema, appLinkSchema, type AppPlatform } from '@entities/memo/app-build/app-build.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import { clientFetch } from '@shared/api/client-fetch'
import { createHubUrl } from '@shared/api/hub-url'

const BUILDS_PATH = '/api/memo/app/builds'

const listSchema = createApiDataSchema(z.array(appBuildSchema))
const linkSchema = createApiDataSchema(appLinkSchema)

export const appBuildApi = {
    list: (signal?: AbortSignal) => clientFetch(createHubUrl(BUILDS_PATH), listSchema, { signal }),
    makeLink: (platform: AppPlatform) => clientFetch(createHubUrl(`${BUILDS_PATH}/${platform}/link`), linkSchema, { method: 'POST' }),
}

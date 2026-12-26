import { queryOptions } from '@tanstack/react-query'
import { z } from 'zod'
import { clientBuildSchema } from '@entities/rbms/client-build/client-build.schema'
import { createApiDataSchema } from '@shared/api/api-envelope'
import type { HubRequest } from '@shared/api/client-fetch'
import { fetchRbms } from '@shared/rbms/api/rbms-request'
import { RBMS_QUERY_KEY } from '@shared/rbms/query/query-key'

export const CLIENT_BUILD_API_PATH = '/admin/builds'

export const clientBuildsQueryOptions = (request: HubRequest = fetchRbms) =>
    queryOptions({
        queryKey: RBMS_QUERY_KEY.ADMIN.BUILDS,
        queryFn: () => request(CLIENT_BUILD_API_PATH, createApiDataSchema(z.array(clientBuildSchema))),
    })

import type { Metadata } from 'next'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { weatherKeyListQueryOptions } from '@entities/gumyo/weather/weather.query'
import { weatherKeyListQuerySchema } from '@entities/gumyo/weather/weather.schema'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { WeatherKeyList } from '@widgets/gumyo/weather-admin/weather-key-list.client'

export const metadata: Metadata = { title: '날씨 API 키' }

export default withConsoleAccess({ section: 'admin', path: '/admin/weather/keys', permission: 'weather:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(weatherKeyListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(weatherKeyListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <WeatherKeyList query={query} canWrite={can('weather:write')} canDelete={can('weather:delete')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})

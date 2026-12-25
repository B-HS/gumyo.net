import type { Metadata } from 'next'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { weatherRequestListQueryOptions } from '@entities/gumyo/weather/weather.query'
import { weatherRequestListQuerySchema } from '@entities/gumyo/weather/weather.schema'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { WeatherLogList } from '@widgets/gumyo/weather-log-list/weather-log-list.client'

export const metadata: Metadata = { title: '날씨 요청 기록' }

export default withConsoleAccess({ section: 'admin', path: '/admin/weather/logs', permission: 'weather:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(weatherRequestListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(weatherRequestListQueryOptions(query, fetchAsViewer)),
                    query.userId && canOpenUsers ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <WeatherLogList query={query} canListUsers={can('user:list')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})

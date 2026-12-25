import type { Metadata } from 'next'
import { forecastCacheQueryOptions } from '@entities/gumyo/weather/weather.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { WeatherCacheList } from '@widgets/gumyo/weather-admin/weather-cache-list.client'
import { weatherCacheListSchema } from '@widgets/gumyo/weather-admin/weather-cache-query'

export const metadata: Metadata = { title: '예보 캐시' }

export default withConsoleAccess({ section: 'admin', path: '/admin/weather/cache', permission: 'weather:read' }, ({ can, searchParams }) => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(forecastCacheQueryOptions(fetchAsViewer))}>
        <WeatherCacheList query={parseListQuery(weatherCacheListSchema, searchParams)} canClear={can('weather:delete')} />
    </PrefetchQueries>
))

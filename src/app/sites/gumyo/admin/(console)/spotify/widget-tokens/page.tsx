import type { Metadata } from 'next'
import { spotifyWidgetListQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import { spotifyWidgetListQuerySchema } from '@entities/gumyo/spotify/spotify.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { SpotifyWidgetList } from '@widgets/gumyo/spotify-admin/spotify-widget-list.client'

export const metadata: Metadata = { title: 'Spotify 위젯 토큰' }

export default withConsoleAccess({ section: 'admin', path: '/admin/spotify/widget-tokens', permission: 'spotify:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(spotifyWidgetListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(spotifyWidgetListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <SpotifyWidgetList query={query} canWrite={can('spotify:write')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})

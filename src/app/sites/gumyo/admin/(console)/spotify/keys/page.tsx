import type { Metadata } from 'next'
import { spotifyKeyListQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import { spotifyKeyListQuerySchema } from '@entities/gumyo/spotify/spotify.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { SpotifyKeyList } from '@widgets/gumyo/spotify-admin/spotify-key-list.client'

export const metadata: Metadata = { title: 'Spotify API 키' }

export default withConsoleAccess({ section: 'admin', path: '/admin/spotify/keys', permission: 'spotify:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(spotifyKeyListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(spotifyKeyListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <SpotifyKeyList query={query} canDelete={can('spotify:delete')} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})

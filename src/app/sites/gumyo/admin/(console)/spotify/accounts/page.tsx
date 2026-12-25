import type { Metadata } from 'next'
import { spotifyAccountListQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import { spotifyAccountListQuerySchema } from '@entities/gumyo/spotify/spotify.schema'
import { userDetailQueryOptions } from '@entities/gumyo/user/user.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { SpotifyAccountList } from '@widgets/gumyo/spotify-admin/spotify-account-list.client'

export const metadata: Metadata = { title: 'Spotify 계정' }

export default withConsoleAccess({ section: 'admin', path: '/admin/spotify/accounts', permission: 'spotify:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(spotifyAccountListQuerySchema, searchParams)
    const canOpenUsers = can('user:get')

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(spotifyAccountListQueryOptions(query, fetchAsViewer)),
                    canOpenUsers && query.userId ? queryClient.prefetchQuery(userDetailQueryOptions(query.userId, fetchAsViewer)) : undefined,
                ])
            }>
            <SpotifyAccountList query={query} canOpenUsers={canOpenUsers} />
        </PrefetchQueries>
    )
})

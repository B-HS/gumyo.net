import type { Metadata } from 'next'
import { myOverviewQueryOptions } from '@entities/gumyo/my-overview/my-overview.query'
import { mySpotifyAccountsQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'
import { SpotifyConnection } from '@widgets/gumyo/spotify-connection/spotify-connection.client'

export const metadata: Metadata = { title: 'Spotify 연결' }

export default withConsoleAccess({ section: 'manage', path: '/manage/connections/spotify' }, () => (
    <PrefetchQueries
        load={(queryClient) =>
            Promise.all([
                queryClient.prefetchQuery(mySpotifyAccountsQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(myOverviewQueryOptions(fetchAsViewer)),
            ])
        }>
        <SpotifyConnection />
    </PrefetchQueries>
))

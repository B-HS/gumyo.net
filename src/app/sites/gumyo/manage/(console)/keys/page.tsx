import type { Metadata } from 'next'
import { myApiTokensQueryOptions } from '@entities/gumyo/api-token/api-token.query'
import { mySpotifyAccountsQueryOptions, mySpotifyKeysQueryOptions, mySpotifyWidgetsQueryOptions } from '@entities/gumyo/spotify/spotify.query'
import { myWeatherKeysQueryOptions } from '@entities/gumyo/weather/weather.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { KeyList } from '@widgets/gumyo/key-list/key-list.client'
import { keyListQuerySchema } from '@widgets/gumyo/key-list/key-row'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '키' }

export default withConsoleAccess({ section: 'manage', path: '/manage/keys' }, ({ searchParams }) => (
    <PrefetchQueries
        load={(queryClient) =>
            Promise.all([
                queryClient.prefetchQuery(myApiTokensQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(myWeatherKeysQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(mySpotifyKeysQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(mySpotifyWidgetsQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(mySpotifyAccountsQueryOptions(fetchAsViewer)),
            ])
        }>
        <KeyList query={parseListQuery(keyListQuerySchema, searchParams)} />
    </PrefetchQueries>
))

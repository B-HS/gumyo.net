import type { Metadata } from 'next'
import { myApiTokenChoicesQueryOptions, myApiTokensQueryOptions } from '@entities/gumyo/api-token/api-token.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { OwnApiTokenList } from '@widgets/gumyo/own-api-token-list/own-api-token-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'API 토큰' }

export default withConsoleAccess({ section: 'manage', path: '/manage/api-tokens' }, () => (
    <PrefetchQueries
        load={(queryClient) =>
            Promise.all([
                queryClient.prefetchQuery(myApiTokensQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(myApiTokenChoicesQueryOptions(fetchAsViewer)),
            ])
        }>
        <OwnApiTokenList />
    </PrefetchQueries>
))

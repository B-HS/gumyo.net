import type { Metadata } from 'next'
import { aiProvidersQueryOptions } from '@entities/ai/ai.query-options'
import { myOverviewQueryOptions } from '@entities/gumyo/my-overview/my-overview.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { AiConnectionPanel } from '@widgets/gumyo/ai-connection/ai-connection-panel.client'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: 'AI 연결' }

export default withConsoleAccess({ section: 'manage', path: '/manage/connections/ai' }, () => (
    <PrefetchQueries
        load={(queryClient) =>
            Promise.all([
                queryClient.prefetchQuery(aiProvidersQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(myOverviewQueryOptions(fetchAsViewer)),
            ])
        }>
        <AiConnectionPanel />
    </PrefetchQueries>
))

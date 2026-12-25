import type { Metadata } from 'next'
import { myOverviewQueryOptions } from '@entities/gumyo/my-overview/my-overview.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { ManageOverview } from '@widgets/gumyo/manage-overview/manage-overview.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '내 현황' }

const ManagePage = withConsoleAccess({ section: 'manage', path: '/manage' }, ({ viewer: { user, timezone } }) => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(myOverviewQueryOptions(fetchAsViewer))}>
        <ManageOverview user={{ name: user.name, email: user.email, role: user.role }} timezone={timezone} />
    </PrefetchQueries>
))

export default ManagePage

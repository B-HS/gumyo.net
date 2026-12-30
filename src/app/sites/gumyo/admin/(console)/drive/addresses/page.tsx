import type { Metadata } from 'next'
import { writtenAddressListQueryOptions } from '@entities/gumyo/drive-admin/drive-admin.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { DriveAddressList } from '@widgets/gumyo/drive-admin/drive-address-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '예전 주소' }

export default withConsoleAccess({ section: 'admin', path: '/admin/drive/addresses', permission: 'drive:read' }, ({ can }) => (
    <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(writtenAddressListQueryOptions(fetchAsViewer))}>
        <DriveAddressList canMove={can('drive:write')} />
    </PrefetchQueries>
))

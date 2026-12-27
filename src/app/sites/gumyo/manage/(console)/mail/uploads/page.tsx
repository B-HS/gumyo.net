import type { Metadata } from 'next'
import { ownMailUploadListQueryOptions } from '@entities/gumyo/mail-upload/mail-upload.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { ownMailUploadListSchema } from '@widgets/gumyo/own-mail-upload-list/own-mail-upload-list-query'
import { OwnMailUploadList } from '@widgets/gumyo/own-mail-upload-list/own-mail-upload-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '올린 첨부' }

export default withConsoleAccess({ section: 'manage', path: '/manage/mail/uploads' }, ({ searchParams }) => {
    const query = parseListQuery(ownMailUploadListSchema, searchParams)

    return (
        <PrefetchQueries load={(queryClient) => queryClient.prefetchQuery(ownMailUploadListQueryOptions(query, fetchAsViewer))}>
            <OwnMailUploadList query={query} />
        </PrefetchQueries>
    )
})

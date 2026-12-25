import type { Metadata } from 'next'
import { mailUploadListQueryOptions, mailUploadSummaryQueryOptions } from '@entities/gumyo/mail-upload/mail-upload.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parseListQuery } from '@shared/gumyo/lib/list-query'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { MailUploadList } from '@widgets/gumyo/mail-upload-list/mail-upload-list.client'
import { mailUploadListSchema } from '@widgets/gumyo/mail-upload-list/mail-upload-list-query'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 첨부' }

export default withConsoleAccess({ section: 'admin', path: '/admin/mail/uploads', permission: 'mail:read' }, ({ can, searchParams }) => {
    const query = parseListQuery(mailUploadListSchema, searchParams)

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(mailUploadListQueryOptions(query, fetchAsViewer)),
                    queryClient.prefetchQuery(mailUploadSummaryQueryOptions(query, fetchAsViewer)),
                ])
            }>
            <MailUploadList query={query} canDelete={can('mail:delete')} canOpenUsers={can('user:get')} />
        </PrefetchQueries>
    )
})

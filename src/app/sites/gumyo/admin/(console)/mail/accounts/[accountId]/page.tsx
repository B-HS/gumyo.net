import type { Metadata } from 'next'
import { adminMailAccountQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { adminMailSyncLogListQueryOptions, mailSyncSessionListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { readFirstParam } from '@shared/lib/search-params'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import {
    ADMIN_MAIL_ACCOUNT_LIST_PATH,
    createAccountLogQuery,
    createAccountSessionQuery,
} from '@widgets/gumyo/mail-account-detail/admin-mail-account-detail-query'
import { AdminMailAccountDetail } from '@widgets/gumyo/mail-account-detail/admin-mail-account-detail.client'
import { MailAccountMissing } from '@widgets/gumyo/mail-account-detail/mail-account-missing'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 계정' }

export default withConsoleAccess<{ accountId: string }>(
    { section: 'admin', path: '/admin/mail/accounts/[accountId]', permission: 'mail:read' },
    ({ can, params, searchParams }) => {
        const accountId = parsePositiveInt(params.accountId)
        if (accountId === null) return <MailAccountMissing listHref={ADMIN_MAIL_ACCOUNT_LIST_PATH} />

        return (
            <PrefetchQueries
                load={(queryClient) =>
                    Promise.all([
                        queryClient.prefetchQuery(adminMailAccountQueryOptions(accountId, fetchAsViewer)),
                        queryClient.prefetchQuery(adminMailSyncLogListQueryOptions(createAccountLogQuery(accountId), fetchAsViewer)),
                        queryClient.prefetchQuery(mailSyncSessionListQueryOptions(createAccountSessionQuery(accountId), fetchAsViewer)),
                    ])
                }>
                <AdminMailAccountDetail
                    accountId={accountId}
                    listSearch={readFirstParam(searchParams.list)}
                    canWrite={can('mail:write')}
                    canOpenUsers={can('user:get')}
                />
            </PrefetchQueries>
        )
    },
)

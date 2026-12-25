import type { Metadata } from 'next'
import { mailFoldersQueryOptions, ownMailAccountListQueryOptions, ownMailAccountQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { mailSyncStatusQueryOptions, ownMailSyncLogListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { parsePositiveInt } from '@shared/lib/parse-positive-int'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { MailAccountMissing } from '@widgets/gumyo/mail-account-detail/mail-account-missing'
import { createOwnAccountLogQuery } from '@widgets/gumyo/mail-account-detail/own-mail-account-detail-query'
import { OwnMailAccountDetail } from '@widgets/gumyo/mail-account-detail/own-mail-account-detail.client'
import { OWN_MAIL_ACCOUNT_PATH } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 계정' }

export default withConsoleAccess<{ accountId: string }>({ section: 'manage', path: '/manage/mail/accounts/[accountId]' }, ({ params }) => {
    const accountId = parsePositiveInt(params.accountId)
    if (accountId === null) return <MailAccountMissing listHref={OWN_MAIL_ACCOUNT_PATH} />

    return (
        <PrefetchQueries
            load={(queryClient) =>
                Promise.all([
                    queryClient.prefetchQuery(ownMailAccountQueryOptions(accountId, fetchAsViewer)),
                    queryClient.prefetchQuery(mailFoldersQueryOptions(accountId, fetchAsViewer)),
                    queryClient.prefetchQuery(ownMailSyncLogListQueryOptions(createOwnAccountLogQuery(accountId), fetchAsViewer)),
                    queryClient.prefetchQuery(mailSyncStatusQueryOptions(accountId, fetchAsViewer)),
                    queryClient.prefetchQuery(ownMailAccountListQueryOptions(fetchAsViewer)),
                ])
            }>
            <OwnMailAccountDetail key={accountId} accountId={accountId} />
        </PrefetchQueries>
    )
})

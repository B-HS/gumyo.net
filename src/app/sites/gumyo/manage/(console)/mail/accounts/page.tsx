import type { Metadata } from 'next'
import { mailProvidersQueryOptions, ownMailAccountListQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { fetchAsViewer } from '@shared/api/hub-server-fetch'
import { withConsoleAccess } from '@widgets/gumyo/console-access/with-console-access'
import { OwnMailAccountList } from '@widgets/gumyo/mail-account-list/own-mail-account-list.client'
import { PrefetchQueries } from '@widgets/gumyo/prefetch-queries/prefetch-queries'

export const metadata: Metadata = { title: '메일 계정' }

const OwnMailAccountsPage = withConsoleAccess({ section: 'manage', path: '/manage/mail/accounts' }, () => (
    <PrefetchQueries
        load={(queryClient) =>
            Promise.all([
                queryClient.prefetchQuery(ownMailAccountListQueryOptions(fetchAsViewer)),
                queryClient.prefetchQuery(mailProvidersQueryOptions(fetchAsViewer)),
            ])
        }>
        <OwnMailAccountList />
    </PrefetchQueries>
))

export default OwnMailAccountsPage

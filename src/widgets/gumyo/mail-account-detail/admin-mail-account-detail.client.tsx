'use client'

import { useQuery } from '@tanstack/react-query'
import { Copy, Ellipsis, History, UserRound } from 'lucide-react'
import type { FC } from 'react'
import { adminMailAccountListQueryOptions, adminMailAccountQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import type { AdminMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { adminMailSyncLogListQueryOptions, mailSyncSessionListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { PageFrame } from '@features/app-shell/page-frame'
import { NeighborNav } from '@features/gumyo/neighbor-nav/neighbor-nav'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { copyText } from '@shared/lib/copy-text'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarTrail } from '@shared/ui/page-bar-trail'
import { Timestamp } from '@shared/ui/timestamp'
import { AdminMailAccountActions } from '@widgets/gumyo/mail-account-detail/admin-mail-account-actions.client'
import {
    ADMIN_MAIL_ACCOUNT_LIST_PATH,
    createAccountLogQuery,
    createAccountSessionQuery,
} from '@widgets/gumyo/mail-account-detail/admin-mail-account-detail-query'
import { MailAccountMissing } from '@widgets/gumyo/mail-account-detail/mail-account-missing'
import { MailAccountOverview } from '@widgets/gumyo/mail-account-detail/mail-account-overview'
import { MailHistorySessions } from '@widgets/gumyo/mail-account-detail/mail-history-sessions'
import { adminMailAccountListSchema } from '@widgets/gumyo/mail-account-list/admin-mail-account-list-query'
import { useRecordNeighbors } from '@widgets/gumyo/record-nav/use-record-neighbors'

export type AdminMailAccountDetailProps = {
    accountId: number
    listSearch: string | undefined
    /** Whether the viewer has `mail:write`. */
    canWrite: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const POLLING_INTERVAL_MS = 5000

const createSyncHref = (accountId: number) => `/admin/mail/sync?accountId=${accountId}`

const createMenuItems = ({ id, email, userId }: AdminMailAccount, canOpenUsers: boolean): ActionMenuItem[] => [
    {
        key: 'copy-email',
        label: '계정 이메일 복사',
        icon: <Copy />,
        onSelect: () => void copyText(email, { success: '계정 이메일 복사됨', error: '계정 이메일 복사 실패' }),
    },
    { key: 'sync-logs', label: '동기화 기록 보기', icon: <History />, href: createSyncHref(id) },
    ...(canOpenUsers ? [{ key: 'user', label: '사용자 보기', icon: <UserRound />, href: `/admin/users/${encodeURIComponent(userId)}` }] : []),
]

/** Mail account of any user. The screen reads every five seconds how a synchronization goes, while one is running. */
export const AdminMailAccountDetail: FC<AdminMailAccountDetailProps> = ({ accountId, listSearch, canWrite, canOpenUsers }) => {
    const accountQuery = useQuery({
        ...adminMailAccountQueryOptions(accountId),
        refetchInterval: ({ state }) => (state.data?.lastSyncStatus === 'running' ? POLLING_INTERVAL_MS : false),
    })
    const { data: account, error } = accountQuery
    const logs = useQuery({
        ...adminMailSyncLogListQueryOptions(createAccountLogQuery(accountId)),
        refetchInterval: ({ state }) =>
            account?.lastSyncStatus === 'running' || state.data?.data[0]?.status === 'running' ? POLLING_INTERVAL_MS : false,
    })
    const sessions = useQuery({
        ...mailSyncSessionListQueryOptions(createAccountSessionQuery(accountId)),
        refetchInterval: ({ state }) =>
            state.data?.data.some(({ status, isStalled }) => status === 'running' && !isStalled) ? POLLING_INTERVAL_MS : false,
    })
    const { listHref, ...neighbors } = useRecordNeighbors({
        recordId: accountId,
        listSearch,
        listPath: ADMIN_MAIL_ACCOUNT_LIST_PATH,
        schema: adminMailAccountListSchema,
        createOptions: (query) => adminMailAccountListQueryOptions(query),
        getId: ({ id }: AdminMailAccount) => id,
        createPath: (id) => `${ADMIN_MAIL_ACCOUNT_LIST_PATH}/${id}`,
    })

    if (isMissing(error)) return <MailAccountMissing listHref={listHref} />

    const handleRetry = () => void accountQuery.refetch()

    return (
        <PageFrame
            back={{ href: listHref, label: '메일 계정 목록' }}
            trail={<PageBarTrail label='현재 위치' items={[{ label: '메일 계정', href: listHref }, { label: account?.email ?? '메일 계정 상세' }]} />}
            end={
                <>
                    <NeighborNav {...neighbors} />
                    {account ? (
                        <ActionMenu
                            items={createMenuItems(account, canOpenUsers)}
                            trigger={
                                <BarIconButton label='더보기'>
                                    <Ellipsis aria-hidden='true' />
                                </BarIconButton>
                            }
                        />
                    ) : null}
                </>
            }>
            {account ? (
                <MailAccountOverview
                    account={account}
                    lastError={account.lastError}
                    folders={{ items: account.folders, hasFailed: false, isRetrying: accountQuery.isFetching, onRetry: handleRetry }}
                    logs={{ items: logs.data?.data, hasFailed: logs.isError, isRetrying: logs.isFetching, onRetry: () => void logs.refetch() }}
                    syncHref={createSyncHref(accountId)}
                    properties={[
                        {
                            id: 'user',
                            label: '사용자',
                            value: (
                                <span className='flex justify-end'>
                                    <UserCell userId={account.userId} email={account.userEmail} canOpenUsers={canOpenUsers} />
                                </span>
                            ),
                        },
                        { id: 'created', label: '연결한 날', value: <Timestamp value={account.createdAt} format='date' /> },
                        { id: 'id', label: 'ID', value: accountId, isMono: true },
                    ]}
                    actions={canWrite ? <AdminMailAccountActions key={accountId} account={account} /> : undefined}>
                    <MailHistorySessions
                        sessions={{
                            items: sessions.data?.data,
                            hasFailed: sessions.isError,
                            isRetrying: sessions.isFetching,
                            onRetry: () => void sessions.refetch(),
                        }}
                    />
                </MailAccountOverview>
            ) : null}
            {!account && error ? (
                <LoadError {...LOAD_ERROR_LABELS} variant='page' headingTag='h1' isRetrying={accountQuery.isFetching} onRetry={handleRetry} />
            ) : null}
            {!account && !error ? <ListSkeleton label='불러오는 중' count={8} /> : null}
        </PageFrame>
    )
}

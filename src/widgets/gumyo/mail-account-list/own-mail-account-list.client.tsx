'use client'

import { useQueries, useQuery } from '@tanstack/react-query'
import { Mail, Plus } from 'lucide-react'
import Link from 'next/link'
import { type FC, useState } from 'react'
import { mailFoldersQueryOptions, ownMailAccountListQueryOptions, useReorderMailAccounts } from '@entities/gumyo/mail-account/mail-account.query'
import { MAIL_ERROR_MESSAGE, type OwnMailAccount } from '@entities/gumyo/mail-account/mail-account.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { MailAccountStatus } from '@features/gumyo/mail-account/mail-account-status'
import { MAIL_PROVIDER_LABEL } from '@features/gumyo/mail-account/mail-provider.constant'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { useConnectResult } from '@shared/gumyo/hooks/use-connect-result'
import { createDetailHref } from '@shared/gumyo/lib/list-query'
import { BarButton } from '@shared/ui/bar-button'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { MailAccountOrderButtons } from '@widgets/gumyo/mail-account-list/mail-account-order-buttons'
import { MailConnectDialog } from '@widgets/gumyo/mail-account-list/mail-connect-dialog.client'

const PATHNAME = '/manage/mail/accounts'
const ADDRESS = { pathname: PATHNAME, query: {} }
const CONNECT_RESULT = {
    successMessage: '메일 계정을 연결했습니다.',
    errorMessageByCode: {
        ...MAIL_ERROR_MESSAGE,
        MAIL_OAUTH_STATE_INVALID: '연결 요청이 만료됐습니다.',
        MAIL_OAUTH_EXCHANGE_FAILED: 'Google 이 연결을 거절했습니다.',
        MAIL_OAUTH_ACCOUNT_TAKEN: '이미 다른 사용자가 연결한 메일 계정입니다.',
    },
} as const
const MUTED_CLASS_NAME = 'text-2xs text-muted-foreground'
const SKELETON_ROW_COUNT = 5

/** Mail accounts of the signed in user, in the order that the user chose. */
export const OwnMailAccountList: FC = () => {
    const [isConnectOpen, setIsConnectOpen] = useState(false)

    const { data: accounts, isError, refetch } = useQuery(ownMailAccountListQueryOptions())
    const folderQueries = useQueries({ queries: (accounts ?? []).map(({ id }) => mailFoldersQueryOptions(id)) })
    const { mutate: reorder } = useReorderMailAccounts()

    const ids = accounts?.map(({ id }) => id) ?? []
    const unreadTexts = new Map(
        folderQueries.map(({ data, isError: hasNoFolders }, index) => {
            const count = data?.reduce((sum, { unreadCount }) => sum + unreadCount, 0)
            return [ids[index], count === undefined ? hasNoFolders && '불러오지 못함' : formatCount(count)] as const
        }),
    )

    const columns: readonly ResourceTableColumn<OwnMailAccount>[] = [
        {
            key: 'order',
            label: '순서',
            isPriority: true,
            className: 'w-18 px-0! text-center',
            render: ({ id, email }) => (
                <MailAccountOrderButtons
                    name={email}
                    index={ids.indexOf(id)}
                    count={ids.length}
                    onMove={(to) => reorder(ids.filter((other) => other !== id).toSpliced(to, 0, id))}
                />
            ),
        },
        {
            key: 'email',
            label: '이메일',
            isPriority: true,
            render: ({ id, email }) => (
                <Link
                    href={createDetailHref(`${PATHNAME}/${id}`, '')}
                    title={email}
                    prefetch={false}
                    className='block max-w-32 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-64'>
                    {email}
                </Link>
            ),
        },
        {
            key: 'displayName',
            label: '이름',
            render: ({ displayName }) =>
                displayName ? (
                    <span title={displayName} className='block max-w-40 truncate leading-normal'>
                        {displayName}
                    </span>
                ) : (
                    <span className={MUTED_CLASS_NAME}>이름 없음</span>
                ),
        },
        { key: 'provider', label: '제공자', className: 'whitespace-nowrap', render: ({ provider }) => MAIL_PROVIDER_LABEL[provider] },
        { key: 'status', label: '상태', isPriority: true, render: (account) => <MailAccountStatus {...account} /> },
        {
            key: 'lastSyncAt',
            label: '마지막 동기화',
            render: ({ lastSyncAt }) => (lastSyncAt ? <Timestamp value={lastSyncAt} /> : <span className={MUTED_CLASS_NAME}>동기화 안 함</span>),
        },
        {
            key: 'unread',
            label: '안 읽음',
            align: 'end',
            className: 'w-24 whitespace-nowrap',
            render: ({ id }) => <span className='font-mono text-2xs tabular-nums'>{unreadTexts.get(id)}</span>,
        },
    ]

    useConnectResult(CONNECT_RESULT)

    return (
        <>
            <ConsolePage
                title='메일 계정'
                end={<BarButton label='계정 연결' icon={<Plus />} tone='primary' onClick={() => setIsConnectOpen(true)} />}
                bottom={<ListFooter {...ADDRESS} pagination={accounts && { total: accounts.length }} hasFailed={isError} />}>
                <ResourceTable
                    {...ADDRESS}
                    label='메일 계정 목록'
                    columns={columns}
                    rows={accounts}
                    getRowId={({ id }) => id.toString()}
                    getRowName={({ email }) => email}
                    empty={{ title: '연결한 메일 계정이 없습니다', icon: <Mail /> }}
                    hasFailed={isError}
                    onRetry={() => refetch()}
                    skeletonRowCount={SKELETON_ROW_COUNT}
                />
            </ConsolePage>
            <MailConnectDialog open={isConnectOpen} returnPath={PATHNAME} onOpenChange={setIsConnectOpen} />
        </>
    )
}

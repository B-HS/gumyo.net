'use client'

import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { type FC, useRef, useState } from 'react'
import type { z } from 'zod'
import { adminMailAccountListQueryOptions, useSetMailAccountActivity } from '@entities/gumyo/mail-account/mail-account.query'
import { type AdminMailAccount, MAIL_ACCOUNT_SYNC_STATUSES, MAIL_PROVIDERS } from '@entities/gumyo/mail-account/mail-account.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { MailAccountStatus } from '@features/gumyo/mail-account/mail-account-status'
import { MAIL_PROVIDER_LABEL } from '@features/gumyo/mail-account/mail-provider.constant'
import { MAIL_ACCOUNT_SYNC_STATUS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createDetailHref, createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { CONSOLE_QUERY_KEY } from '@shared/gumyo/query/query-key'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { formatCount } from '@shared/ui/format-count'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { type adminMailAccountListSchema, MAIL_ACCOUNT_SEARCH_MAX_LENGTH } from '@widgets/gumyo/mail-account-list/admin-mail-account-list-query'
import { AdminMailAccountRowMenu } from '@widgets/gumyo/mail-account-list/admin-mail-account-row-menu.client'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type AdminMailAccountListProps = {
    query: z.output<typeof adminMailAccountListSchema>
    /** Whether the viewer has `mail:write`. */
    canWrite: boolean
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/mail/accounts'
const POLLING_INTERVAL_MS = 5000
const ACTIVITY_LABEL = { true: '사용 중', false: '사용 중지' } as const
const PROVIDER_OPTIONS = MAIL_PROVIDERS.map((provider) => ({ value: provider, label: MAIL_PROVIDER_LABEL[provider] }))
const STATUS_OPTIONS = MAIL_ACCOUNT_SYNC_STATUSES.map((status) => ({ value: status, label: MAIL_ACCOUNT_SYNC_STATUS_LABEL[status] }))
const ACTIVITY_OPTIONS = Object.entries(ACTIVITY_LABEL).map(([value, label]) => ({ value, label }))

const getConditions = ({ provider, isActive, lastSyncStatus }: AdminMailAccountListProps['query']): readonly ListCondition[] => [
    ...(provider ? [{ name: '제공자', value: MAIL_PROVIDER_LABEL[provider], params: ['provider'] }] : []),
    ...(isActive === undefined ? [] : [{ name: '사용 여부', value: ACTIVITY_LABEL[isActive ? 'true' : 'false'], params: ['isActive'] }]),
    ...(lastSyncStatus ? [{ name: '동기화', value: MAIL_ACCOUNT_SYNC_STATUS_LABEL[lastSyncStatus], params: ['lastSyncStatus'] }] : []),
]

const getPollingInterval = (accounts: readonly AdminMailAccount[] = []) =>
    accounts.some(({ lastSyncStatus }) => lastSyncStatus === 'running') ? POLLING_INTERVAL_MS : false

export const AdminMailAccountList: FC<AdminMailAccountListProps> = ({ query, canWrite, canListUsers, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [disableTarget, setDisableTarget] = useState<AdminMailAccount | null>(null)
    const [isDisableOpen, setIsDisableOpen] = useState(false)

    const queryClient = useQueryClient()
    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...adminMailAccountListQueryOptions(query),
        placeholderData: keepPreviousData,
        refetchInterval: ({ state }) => getPollingInterval(state.data?.data),
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: query.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })
    const { mutateAsync: setActivity } = useSetMailAccountActivity()

    const address = { pathname: PATHNAME, query }
    const listSearch = createListSearch(query)

    const handleAskDisable = (account: AdminMailAccount) => {
        setDisableTarget(account)
        setIsDisableOpen(true)
    }

    const handleDisable = async () => {
        if (disableTarget === null) return true

        try {
            await setActivity({ id: disableTarget.id, isActive: false })
            return true
        } catch (error) {
            if (!isMissing(error)) return false
            void queryClient.invalidateQueries({ queryKey: CONSOLE_QUERY_KEY.MAIL_ACCOUNTS.ALL })
            return true
        }
    }

    const handleDisableCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-mail-account-menu='${disableTarget?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const menuColumn: ResourceTableColumn<AdminMailAccount> = {
        key: 'menu',
        label: '메뉴',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (account) => <AdminMailAccountRowMenu account={account} onRequestDisable={() => handleAskDisable(account)} />,
    }
    const columns: readonly ResourceTableColumn<AdminMailAccount>[] = [
        {
            key: 'user',
            label: '사용자',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'email',
            label: '계정',
            isPriority: true,
            render: ({ id, email }) => (
                <Link
                    href={createDetailHref(`${PATHNAME}/${id}`, listSearch)}
                    title={email}
                    prefetch={false}
                    className='block max-w-40 truncate leading-normal font-medium underline-offset-4 hover:underline md:max-w-64'>
                    {email}
                </Link>
            ),
        },
        { key: 'provider', label: '제공자', render: ({ provider }) => MAIL_PROVIDER_LABEL[provider] },
        {
            key: 'status',
            label: '상태',
            isPriority: true,
            render: ({ isActive, lastSyncStatus }) => <MailAccountStatus isActive={isActive} lastSyncStatus={lastSyncStatus} />,
        },
        {
            key: 'lastSyncAt',
            label: '마지막 동기화',
            render: ({ lastSyncAt, lastSyncStatus, lastError }) => (
                <span className='flex items-center gap-2'>
                    {lastSyncAt ? <Timestamp value={lastSyncAt} /> : <span className='text-2xs text-muted-foreground'>기록 없음</span>}
                    {lastSyncStatus === 'error' && lastError ? (
                        <span title={lastError} className='block max-w-48 truncate text-2xs leading-normal text-muted-foreground'>
                            {lastError}
                        </span>
                    ) : null}
                </span>
            ),
        },
        {
            key: 'messageCount',
            label: '메일 수',
            align: 'end',
            className: 'font-mono text-2xs whitespace-nowrap tabular-nums',
            render: ({ messageCount }) => formatCount(messageCount),
        },
        ...(canWrite ? [menuColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='메일 계정'
                scrollKey={listSearch}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='메일 계정'
                        search={{ label: '이메일', placeholder: '이메일', maxLength: MAIL_ACCOUNT_SEARCH_MAX_LENGTH }}
                        conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                        <ListSelect {...address} label='제공자' param='provider' allLabel='전체 제공자' options={PROVIDER_OPTIONS} />
                        <ListSelect {...address} label='동기화 상태' param='lastSyncStatus' allLabel='전체 동기화' options={STATUS_OPTIONS} />
                        <ListToggleGroup {...address} label='사용 여부' param='isActive' allLabel='전체' options={ACTIVITY_OPTIONS} />
                        <UserFilter {...address} condition={userCondition} canListUsers={canListUsers} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='메일 계정 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id.toString()}
                        getRowName={({ email }) => email}
                        empty={{ title: '메일 계정이 없습니다', icon: <Mail /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <ConfirmDialog
                open={isDisableOpen}
                onOpenChange={setIsDisableOpen}
                title={`'${disableTarget?.email ?? ''}' 계정의 사용을 중지할까요?`}
                description={`${disableTarget?.userEmail ?? '사용자'}의 메일 계정입니다. 동기화와 발송이 멈춥니다. 본인이 다시 켤 수 있습니다.`}
                cancelLabel='취소'
                confirmLabel='사용 중지'
                isDestructive={false}
                onConfirm={handleDisable}
                onCloseAutoFocus={handleDisableCloseFocus}
            />
        </>
    )
}

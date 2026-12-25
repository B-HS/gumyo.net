'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Mail } from 'lucide-react'
import Link from 'next/link'
import { type FC, useRef } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ownMailAccountListQueryOptions } from '@entities/gumyo/mail-account/mail-account.query'
import { ownMailSyncLogListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { MAIL_SYNC_LOG_STATUS_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { LOAD_ERROR_LABELS } from '@shared/gumyo/constants/label'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref } from '@shared/gumyo/lib/list-query'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { MailSyncLogTable } from '@widgets/gumyo/mail-sync/mail-sync-log-table.client'
import { OWN_MAIL_ACCOUNT_PATH, OWN_MAIL_SYNC_PATH, type OwnMailSyncAddress } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { MailSyncStatusRows } from '@widgets/gumyo/mail-sync/mail-sync-status-rows.client'
import { useOwnSyncStatuses } from '@widgets/gumyo/mail-sync/use-own-sync-statuses'

type OwnMailSyncProps = { query: OwnMailSyncAddress }

const SKELETON_COUNT = 2
const STATUS_OPTIONS = Object.entries(MAIL_SYNC_LOG_STATUS_LABEL).map(([value, label]) => ({ value, label }))

/** The content keeps its place when the filters change, because a new `scrollKey` would end the fetching of older mail in the rows. */
export const OwnMailSync: FC<OwnMailSyncProps> = ({ query }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const accounts = useQuery(ownMailAccountListQueryOptions())
    const statuses = useOwnSyncStatuses()
    const { data, isError, isPlaceholderData, refetch } = useQuery({ ...ownMailSyncLogListQueryOptions(query), placeholderData: keepPreviousData })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(OWN_MAIL_SYNC_PATH, query, { page }),
    })

    const { accountId, status } = query
    const list = { pathname: OWN_MAIL_SYNC_PATH, query }
    const hasNoAccount = accounts.data?.length === 0

    const getAccountText = () => {
        if (accounts.data === undefined) return '고른 계정'
        return accounts.data.find(({ id }) => id === accountId)?.email ?? '없는 계정'
    }

    const renderAccounts = () => {
        if (accounts.data) return <MailSyncStatusRows accounts={accounts.data} statuses={statuses} />
        if (!accounts.isError) return <ListSkeleton label='계정 불러오는 중' variant='double' count={SKELETON_COUNT} hasTrailing />

        return (
            <LoadError
                {...LOAD_ERROR_LABELS}
                title='계정을 불러오지 못했습니다'
                nextFocusRef={contentRef}
                isRetrying={accounts.isFetching}
                onRetry={() => accounts.refetch()}
            />
        )
    }

    return (
        <ConsolePage
            title='메일 동기화 기록'
            toolbar={
                hasNoAccount ? undefined : (
                    <ListToolbar
                        {...list}
                        label='동기화 기록'
                        conditions={[
                            ...(accountId === undefined ? [] : [{ name: '계정', value: getAccountText(), params: ['accountId'] }]),
                            ...(status ? [{ name: '상태', value: MAIL_SYNC_LOG_STATUS_LABEL[status], params: ['status'] }] : []),
                        ]}>
                        <ListSelect
                            {...list}
                            label='계정'
                            param='accountId'
                            allLabel='모든 계정'
                            options={(accounts.data ?? []).map(({ id, email }) => ({ value: id.toString(), label: email }))}
                        />
                        <ListSelect {...list} label='상태' param='status' allLabel='전체 상태' options={STATUS_OPTIONS} />
                    </ListToolbar>
                )
            }
            bottom={<ListFooter {...list} pagination={data?.pagination} hasFailed={isError} />}>
            {hasNoAccount ? (
                <EmptyState
                    icon={<Mail />}
                    title='연결한 메일 계정이 없습니다'
                    description='계정을 연결하면 동기화 기록이 여기에 남습니다.'
                    action={
                        <Button asChild variant='outline' size='sm'>
                            <Link href={OWN_MAIL_ACCOUNT_PATH}>메일 계정으로 가기</Link>
                        </Button>
                    }
                />
            ) : (
                <div
                    ref={contentRef}
                    role='group'
                    tabIndex={-1}
                    aria-label='메일 동기화 영역'
                    className='flex grow flex-col focus-visible:-outline-offset-1'>
                    {renderAccounts()}
                    <MailSyncLogTable
                        {...list}
                        accountPath={OWN_MAIL_ACCOUNT_PATH}
                        rows={isPastEnd ? undefined : data?.data}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            )}
        </ConsolePage>
    )
}

'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { FC } from 'react'
import { adminMailSyncLogListQueryOptions, mailSyncSessionListQueryOptions } from '@entities/gumyo/mail-sync/mail-sync.query'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { createPeriodConditions } from '@features/gumyo/list-toolbar/create-period-conditions'
import { ListDateRange } from '@features/gumyo/list-toolbar/list-date-range.client'
import { ListSelect } from '@features/gumyo/list-toolbar/list-select.client'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { MAIL_SYNC_LOG_STATUS_LABEL, MAIL_SYNC_TYPE_LABEL } from '@features/gumyo/mail-account/mail-sync-label.constant'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { MailSyncLogTable } from '@widgets/gumyo/mail-sync/mail-sync-log-table.client'
import { ADMIN_MAIL_ACCOUNT_PATH, ADMIN_MAIL_SYNC_PATH, type AdminMailSyncAddress, SESSION_VIEW } from '@widgets/gumyo/mail-sync/mail-sync-query'
import { MAIL_SYNC_SESSION_STATUS_LABEL } from '@widgets/gumyo/mail-sync/mail-sync-session-label.constant'
import { MailSyncSessionTable } from '@widgets/gumyo/mail-sync/mail-sync-session-table.client'
import { SyncAccountFilter } from '@widgets/gumyo/mail-sync/sync-account-filter.client'
import { useAccountCondition } from '@widgets/gumyo/mail-sync/use-account-condition'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'
import { UserFilter } from '@widgets/gumyo/user-filter/user-filter.client'

type AdminMailSyncProps = {
    address: AdminMailSyncAddress
    /** Whether the viewer has `user:list`. */
    canListUsers: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const toOptions = (labels: Readonly<Record<string, string>>) => Object.entries(labels).map(([value, label]) => ({ value, label }))

const VIEW_OPTIONS = [{ value: SESSION_VIEW, label: '지난 메일 받기' }]
const LOG_STATUS_OPTIONS = toOptions(MAIL_SYNC_LOG_STATUS_LABEL)
const SESSION_STATUS_OPTIONS = toOptions(MAIL_SYNC_SESSION_STATUS_LABEL)
const TYPE_OPTIONS = toOptions(MAIL_SYNC_TYPE_LABEL)

const getRecordConditions = ({ view, conditions }: AdminMailSyncAddress): readonly ListCondition[] => {
    if (view === SESSION_VIEW)
        return conditions.status ? [{ name: '상태', value: MAIL_SYNC_SESSION_STATUS_LABEL[conditions.status], params: ['status'] }] : []

    const { status, syncType } = conditions
    return [
        ...(status ? [{ name: '상태', value: MAIL_SYNC_LOG_STATUS_LABEL[status], params: ['status'] }] : []),
        ...(syncType ? [{ name: '종류', value: MAIL_SYNC_TYPE_LABEL[syncType], params: ['syncType'] }] : []),
    ]
}

export const AdminMailSync: FC<AdminMailSyncProps> = ({ address, canListUsers, canOpenUsers }) => {
    const { view, conditions } = address
    const isSessionView = view === SESSION_VIEW

    const logs = useQuery({
        ...adminMailSyncLogListQueryOptions(isSessionView ? {} : address.conditions),
        enabled: !isSessionView,
        placeholderData: keepPreviousData,
    })
    const sessions = useQuery({
        ...mailSyncSessionListQueryOptions(isSessionView ? address.conditions : {}),
        enabled: isSessionView,
        placeholderData: keepPreviousData,
    })
    const { data, isError, isPlaceholderData, refetch } = isSessionView ? sessions : logs
    const query = { view, ...conditions }
    const isPastEnd = useLastPage({
        page: conditions.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(ADMIN_MAIL_SYNC_PATH, query, { page }),
    })
    const userCondition = useUserCondition({
        userId: conditions.userId,
        canOpenUsers,
        firstEmail: isPlaceholderData ? undefined : data?.data[0]?.userEmail,
    })
    const accountCondition = useAccountCondition(conditions.accountId)

    const { from, to } = conditions
    const list = { pathname: ADMIN_MAIL_SYNC_PATH, query }
    const table = { ...list, hasFailed: isError, isRefreshing: isPlaceholderData, onRetry: () => refetch() }

    return (
        <ConsolePage
            title='메일 동기화 기록'
            scrollKey={createListSearch(query)}
            toolbar={
                <ListToolbar
                    {...list}
                    label='동기화 기록'
                    conditions={[
                        ...getRecordConditions(address),
                        ...(userCondition ? [userCondition] : []),
                        ...(accountCondition ? [accountCondition] : []),
                        ...createPeriodConditions({ from, to }),
                    ]}>
                    <ListToggleGroup
                        pathname={ADMIN_MAIL_SYNC_PATH}
                        query={{ ...query, status: undefined, syncType: undefined }}
                        label='보기'
                        param='view'
                        allLabel='기록'
                        options={VIEW_OPTIONS}
                    />
                    <ListSelect
                        {...list}
                        label='상태'
                        param='status'
                        allLabel='전체 상태'
                        options={isSessionView ? SESSION_STATUS_OPTIONS : LOG_STATUS_OPTIONS}
                    />
                    {isSessionView ? null : <ListSelect {...list} label='종류' param='syncType' allLabel='전체 종류' options={TYPE_OPTIONS} />}
                    <UserFilter
                        pathname={ADMIN_MAIL_SYNC_PATH}
                        query={{ ...query, accountId: undefined }}
                        condition={userCondition}
                        canListUsers={canListUsers}
                    />
                    <SyncAccountFilter {...list} condition={accountCondition} />
                    <ListDateRange {...list} label='기간' />
                </ListToolbar>
            }
            bottom={<ListFooter {...list} pagination={data?.pagination} hasFailed={isError} />}>
            {isSessionView ? (
                <MailSyncSessionTable {...table} rows={isPastEnd ? undefined : sessions.data?.data} />
            ) : (
                <MailSyncLogTable {...table} accountPath={ADMIN_MAIL_ACCOUNT_PATH} rows={isPastEnd ? undefined : logs.data?.data} />
            )}
        </ConsolePage>
    )
}

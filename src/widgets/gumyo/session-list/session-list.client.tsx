'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Ellipsis, LogOut, MonitorSmartphone } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Badge } from '@sharpening/core/components/badge'
import { Button } from '@sharpening/core/components/button'
import { userSessionListQueryOptions } from '@entities/gumyo/user-session/user-session.query'
import type { UserSession, UserSessionListQuery } from '@entities/gumyo/user-session/user-session.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { type ListCondition, ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { parseUserAgent } from '@features/gumyo/user-agent/parse-user-agent'
import { UserCell } from '@features/gumyo/user-cell/user-cell'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ActionMenu } from '@shared/ui/action-menu'
import { Timestamp } from '@shared/ui/timestamp'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'
import { SessionEndDialog } from '@widgets/gumyo/session-list/session-end-dialog.client'
import { SessionQuickView } from '@widgets/gumyo/session-list/session-quick-view.client'
import { useUserCondition } from '@widgets/gumyo/user-filter/use-user-condition'

type SessionListProps = {
    /** Without `state` the list has the sessions that still work. */
    query: UserSessionListQuery & { page: number }
    viewerId: string
    /** Whether the viewer has `session:revoke`. */
    canRevoke: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/sessions'
const DEFAULT_SORT = { key: 'createdAt', order: 'desc' } as const
const STATE_LABEL = { active: '유효', expired: '만료', all: '전체' } as const
const STATE_OPTIONS = [
    { value: 'expired', label: STATE_LABEL.expired },
    { value: 'all', label: STATE_LABEL.all },
]

const getConditions = ({ state }: UserSessionListQuery): readonly ListCondition[] =>
    state ? [{ name: '상태', value: STATE_LABEL[state], params: ['state'] }] : []

export const SessionList: FC<SessionListProps> = ({ query, viewerId, canRevoke, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [quickViewSession, setQuickViewSession] = useState<UserSession | null>(null)
    const [isQuickViewOpen, setIsQuickViewOpen] = useState(false)
    const [endTarget, setEndTarget] = useState<{ session: UserSession; isEveryDevice: boolean } | null>(null)
    const [isEndOpen, setIsEndOpen] = useState(false)

    const { data, dataUpdatedAt, isError, isPlaceholderData, refetch } = useQuery({
        ...userSessionListQueryOptions(query),
        placeholderData: keepPreviousData,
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

    const address = { pathname: PATHNAME, query }

    const isExpired = ({ expiresAt }: UserSession) => Date.parse(expiresAt) < dataUpdatedAt

    const handleQuickView = (session: UserSession) => {
        setQuickViewSession(session)
        setIsQuickViewOpen(true)
    }

    const handleAskEnd = (session: UserSession, isEveryDevice: boolean) => {
        setEndTarget({ session, isEveryDevice })
        setIsEndOpen(true)
    }

    const handleEndCloseFocus = (event: Event) => {
        event.preventDefault()
        const buttons = [...(contentRef.current?.querySelectorAll<HTMLElement>('[data-session-menu]') ?? [])]
        const button = buttons.find(({ dataset }) => dataset.sessionMenu === endTarget?.session.id)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const menuColumn: ResourceTableColumn<UserSession> = {
        key: 'menu',
        label: '메뉴',
        isPriority: true,
        className: 'w-10 px-0! text-center',
        render: (session) => (
            <ActionMenu
                trigger={
                    <Button
                        variant='ghost'
                        size='bar-icon'
                        aria-label={`${session.userEmail} ${parseUserAgent(session.userAgent)} 메뉴`}
                        data-session-menu={session.id}
                        className='w-10 text-muted-foreground hover:text-foreground'>
                        <Ellipsis aria-hidden='true' />
                    </Button>
                }
                items={[
                    { key: 'end-one', label: '이 기기 끊기', icon: <LogOut />, isDestructive: true, onSelect: () => handleAskEnd(session, false) },
                    {
                        key: 'end-all',
                        label: '이 사용자의 모든 기기 끊기',
                        icon: <MonitorSmartphone />,
                        isDestructive: true,
                        onSelect: () => handleAskEnd(session, true),
                    },
                ]}
            />
        ),
    }
    const columns: readonly ResourceTableColumn<UserSession>[] = [
        {
            key: 'user',
            label: '사용자',
            isPriority: true,
            className: 'max-md:max-w-40',
            render: ({ userId, userEmail }) => <UserCell userId={userId} email={userEmail} canOpenUsers={canOpenUsers} />,
        },
        {
            key: 'device',
            label: '기기',
            isPriority: true,
            render: ({ userAgent, isCurrent }) => (
                <span className='flex items-center gap-2 whitespace-nowrap'>
                    {parseUserAgent(userAgent)}
                    {isCurrent ? <Badge variant='outline'>지금 세션</Badge> : null}
                </span>
            ),
        },
        { key: 'ip', label: 'IP', className: 'font-mono text-2xs whitespace-nowrap', render: ({ ipAddress }) => ipAddress },
        {
            key: 'createdAt',
            label: '만든 시각',
            sortKey: 'createdAt',
            firstOrder: 'desc',
            render: ({ createdAt }) => <Timestamp value={createdAt} />,
        },
        {
            key: 'updatedAt',
            label: '최근 사용',
            sortKey: 'updatedAt',
            firstOrder: 'desc',
            render: ({ updatedAt }) => <Timestamp value={updatedAt} />,
        },
        {
            key: 'expiresAt',
            label: '만료',
            sortKey: 'expiresAt',
            firstOrder: 'desc',
            render: (session) => (
                <span className='flex items-center gap-2 whitespace-nowrap'>
                    <Timestamp value={session.expiresAt} />
                    {isExpired(session) ? <span className='text-2xs text-muted-foreground'>만료됨</span> : null}
                </span>
            ),
        },
        ...(canRevoke ? [menuColumn] : []),
    ]

    return (
        <>
            <ConsolePage
                title='세션'
                scrollKey={createListSearch({ ...query, sort: undefined, order: undefined })}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='세션'
                        search={{ label: '이메일', placeholder: '이메일' }}
                        conditions={[...getConditions(query), ...(userCondition ? [userCondition] : [])]}>
                        <ListToggleGroup {...address} label='상태' param='state' allLabel={STATE_LABEL.active} options={STATE_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='세션 목록'
                        columns={columns}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id}
                        getRowName={({ userEmail, userAgent }) => `${userEmail} ${parseUserAgent(userAgent)}`}
                        defaultSort={DEFAULT_SORT}
                        empty={{ title: '유효한 세션이 없습니다', icon: <MonitorSmartphone /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                        onQuickView={handleQuickView}
                    />
                </div>
            </ConsolePage>
            {quickViewSession ? (
                <SessionQuickView
                    session={quickViewSession}
                    isExpired={isExpired(quickViewSession)}
                    isOpen={isQuickViewOpen}
                    onOpenChange={setIsQuickViewOpen}
                />
            ) : null}
            {endTarget ? (
                <SessionEndDialog
                    {...endTarget}
                    isOwn={endTarget.session.userId === viewerId}
                    isExpired={isExpired(endTarget.session)}
                    isOpen={isEndOpen}
                    onOpenChange={setIsEndOpen}
                    onCloseAutoFocus={handleEndCloseFocus}
                />
            ) : null}
        </>
    )
}

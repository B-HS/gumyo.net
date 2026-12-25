'use client'

import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { CalendarSync } from 'lucide-react'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { adminCalendarSubscriptionsQueryOptions, useSetCalendarSubscriptionActive } from '@entities/gumyo/calendar-admin/calendar-admin.query'
import type { AdminCalendarSubscription } from '@entities/gumyo/calendar-admin/calendar-admin.schema'
import { ListFooter } from '@features/gumyo/list-footer/list-footer'
import { ListToggleGroup } from '@features/gumyo/list-toolbar/list-toggle-group'
import { ListToolbar } from '@features/gumyo/list-toolbar/list-toolbar'
import { ResourceTable } from '@features/gumyo/resource-table/resource-table'
import type { ResourceTableColumn } from '@features/gumyo/resource-table/resource-table.type'
import { StatusBadge } from '@features/gumyo/status-badge/status-badge'
import { useLastPage } from '@shared/gumyo/hooks/use-last-page'
import { isMissing } from '@shared/gumyo/lib/error-message'
import { createListHref, createListSearch } from '@shared/gumyo/lib/list-query'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { Timestamp } from '@shared/ui/timestamp'
import { type CalendarSubscriptionListAddress, toCalendarListQuery } from '@widgets/gumyo/calendar-admin/calendar-list-query'
import { createOwnerColumn, UNKNOWN_OWNER_TEXT } from '@widgets/gumyo/calendar-admin/create-owner-column'
import { ConsolePage } from '@widgets/gumyo/console-page/console-page'

type CalendarSubscriptionListProps = {
    query: CalendarSubscriptionListAddress
    /** Whether the viewer has `calendar:write`. */
    canWrite: boolean
    /** Whether the viewer has `user:get`. */
    canOpenUsers: boolean
}

const PATHNAME = '/admin/calendar/subscriptions'
const DEFAULT_SORT = { key: 'createdAt', order: 'desc' } as const
const ACTIVE_LABEL = { true: '사용 중', false: '꺼짐' } as const
const ACTIVE_OPTIONS = [
    { value: 'true', label: ACTIVE_LABEL.true },
    { value: 'false', label: ACTIVE_LABEL.false },
]
const TURN_OFF_TEXT = { action: '연동 끊기', question: '달력 연동을 끊을까요?', description: '이 사용자의 휴대폰 달력 연동이 멈춥니다.' } as const
const TURN_ON_TEXT = {
    action: '다시 켜기',
    question: '달력 연동을 다시 켤까요?',
    description: '주소가 새로 만들어져 사용자가 다시 등록해야 합니다.',
} as const

const getActiveLabel = (isActive: boolean) => (isActive ? ACTIVE_LABEL.true : ACTIVE_LABEL.false)
const getSwitchText = (isActive: boolean) => (isActive ? TURN_OFF_TEXT : TURN_ON_TEXT)
const getOwnerName = ({ userEmail }: Pick<AdminCalendarSubscription, 'userEmail'>) => userEmail ?? UNKNOWN_OWNER_TEXT

const COLUMNS: readonly ResourceTableColumn<AdminCalendarSubscription>[] = [
    {
        key: 'name',
        label: '이름',
        render: ({ name }) => (
            <span title={name ?? undefined} className='block max-w-56 truncate leading-normal'>
                {name}
            </span>
        ),
    },
    {
        key: 'active',
        label: '사용 여부',
        isPriority: true,
        render: ({ isActive }) => <StatusBadge tone={isActive ? 'success' : 'neutral'} label={getActiveLabel(isActive)} />,
    },
    {
        key: 'lastAccessedAt',
        label: '마지막 접속',
        render: ({ lastAccessedAt }) =>
            lastAccessedAt ? <Timestamp value={lastAccessedAt} /> : <span className='text-muted-foreground'>접속 없음</span>,
    },
    {
        key: 'createdAt',
        label: '만든 날',
        sortKey: DEFAULT_SORT.key,
        firstOrder: DEFAULT_SORT.order,
        render: ({ createdAt }) => <Timestamp value={createdAt} format='date' />,
    },
]

/** Calendars that users read in the calendar of their phone. The secret addresses are not here, not even in part. */
export const CalendarSubscriptionList: FC<CalendarSubscriptionListProps> = ({ query, canWrite, canOpenUsers }) => {
    const contentRef = useRef<HTMLDivElement>(null)

    const [target, setTarget] = useState<AdminCalendarSubscription | null>(null)
    const [isConfirmOpen, setIsConfirmOpen] = useState(false)

    const { data, isError, isPlaceholderData, refetch } = useQuery({
        ...adminCalendarSubscriptionsQueryOptions(toCalendarListQuery(query)),
        placeholderData: keepPreviousData,
    })
    const isPastEnd = useLastPage({
        page: query.page,
        totalPages: isPlaceholderData ? undefined : data?.pagination.totalPages,
        getHref: (page) => createListHref(PATHNAME, query, { page }),
    })
    const { mutateAsync: setActive } = useSetCalendarSubscriptionActive()

    const address = { pathname: PATHNAME, query }
    const conditions = query.isActive === undefined ? [] : [{ name: '사용 여부', value: getActiveLabel(query.isActive), params: ['isActive'] }]
    const targetText = getSwitchText(target?.isActive ?? true)

    const handleAsk = (subscription: AdminCalendarSubscription) => {
        setTarget(subscription)
        setIsConfirmOpen(true)
    }

    const handleConfirm = async () => {
        if (target === null) return true

        try {
            await setActive({ id: target.id, isActive: !target.isActive })
            return true
        } catch (error) {
            if (!isMissing(error)) return false
            void refetch()
            return true
        }
    }

    const handleCloseFocus = (event: Event) => {
        event.preventDefault()
        const button = contentRef.current?.querySelector<HTMLElement>(`[data-subscription-switch='${target?.id}']`)
        const table = contentRef.current?.querySelector<HTMLElement>('[data-slot=resource-table]')
        ;(button ?? table)?.focus()
    }

    const switchColumn: ResourceTableColumn<AdminCalendarSubscription> = {
        key: 'switch',
        label: '연동',
        isPriority: true,
        className: 'py-0!',
        render: (subscription) => {
            const { action } = getSwitchText(subscription.isActive)

            return (
                <Button
                    variant='outline'
                    size='xs'
                    aria-label={`${getOwnerName(subscription)} ${action}`}
                    data-subscription-switch={subscription.id}
                    onClick={() => handleAsk(subscription)}>
                    {action}
                </Button>
            )
        },
    }

    return (
        <>
            <ConsolePage
                title='구독'
                scrollKey={createListSearch(query)}
                toolbar={
                    <ListToolbar
                        {...address}
                        label='구독'
                        search={{ label: '이름이나 이메일', placeholder: '이름이나 이메일' }}
                        conditions={conditions}>
                        <ListToggleGroup {...address} label='사용 여부' param='isActive' allLabel='전체' options={ACTIVE_OPTIONS} />
                    </ListToolbar>
                }
                bottom={<ListFooter {...address} pagination={data?.pagination} hasFailed={isError} />}>
                <div ref={contentRef} className='flex grow flex-col'>
                    <ResourceTable
                        {...address}
                        label='구독 목록'
                        columns={[{ ...createOwnerColumn(canOpenUsers), isPriority: true }, ...COLUMNS, ...(canWrite ? [switchColumn] : [])]}
                        rows={isPastEnd ? undefined : data?.data}
                        getRowId={({ id }) => id}
                        getRowName={getOwnerName}
                        defaultSort={DEFAULT_SORT}
                        empty={{ title: '구독이 없습니다', icon: <CalendarSync /> }}
                        hasFailed={isError}
                        isRefreshing={isPlaceholderData}
                        onRetry={() => refetch()}
                    />
                </div>
            </ConsolePage>
            <ConfirmDialog
                open={isConfirmOpen}
                onOpenChange={setIsConfirmOpen}
                title={`${target ? getOwnerName(target) : ''}의 ${targetText.question}`}
                description={targetText.description}
                cancelLabel='취소'
                confirmLabel={targetText.action}
                isDestructive={target?.isActive ?? true}
                onConfirm={handleConfirm}
                onCloseAutoFocus={handleCloseFocus}
            />
        </>
    )
}

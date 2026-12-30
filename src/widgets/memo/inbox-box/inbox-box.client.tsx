'use client'

import { useInfiniteQuery, useQuery } from '@tanstack/react-query'
import {
    AlarmClock,
    AtSign,
    Bell,
    CheckCheck,
    CopyPlus,
    Ellipsis,
    Inbox,
    type LucideIcon,
    MessageSquare,
    PencilLine,
    Settings2,
    SmilePlus,
    UserPlus,
    UserRoundCheck,
    Webhook,
    Zap,
} from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { Button } from '@sharpening/core/components/button'
import { VirtualScroll } from '@sharpening/core/components/virtual-scroll'
import { notificationsQueryOptions, schedulesQueryOptions } from '@entities/memo/notification/notification.query'
import type { MemoNotification, MemoSchedule, NotificationKind, NotificationShelf } from '@entities/memo/notification/notification.schema'
import { findRepeatChoice } from '@entities/memo/reminder/reminder-choices'
import { ListEnd } from '@features/memo/list-end/list-end'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoCalendar } from '@features/memo/memo-store/use-memo-calendar'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { useNotificationCommands } from '@features/memo/notification/use-notification-commands'
import { useNotificationText } from '@features/memo/notification/use-notification-text'
import { getSnoozeEnd, SNOOZE_CHOICES } from '@features/memo/reminder/snooze-choices'
import { createListHref, createPageHref, createSettingsHref, createThreadHref, createWebhookHref } from '@shared/memo/lib/memo-route'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { BottomBar } from '@shared/ui/bottom-bar'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { SegmentedControl } from '@shared/ui/segmented-control'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type InboxBoxProps = {
    /** The memo that is open. */
    selectedId: string | null
    onDialogOpen: (dialog: MemoDialog) => void
    /** Called when something in the box opens another screen. */
    onClose: () => void
}

/** What is still to ring is no shelf of the hub. */
type InboxTab = NotificationShelf | 'coming'

const TABS: readonly InboxTab[] = ['inbox', 'unread', 'coming', 'archived']
const SKELETON_COUNT = 6
const ROW_CLASS = 'flex min-h-14 items-stretch border-b border-border'
const LINK_CLASS =
    'flex min-w-0 flex-1 items-center gap-3 py-2 ps-3.5 outline-none hover:bg-muted/40 focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'

const KIND_ICONS: Readonly<Record<NotificationKind, LucideIcon>> = {
    reminder: AlarmClock,
    mention: AtSign,
    comment: MessageSquare,
    reply: MessageSquare,
    reaction: SmilePlus,
    suggestion: PencilLine,
    invite: UserPlus,
    access_request: UserPlus,
    assigned: UserRoundCheck,
    automation: Zap,
    webhook: Webhook,
}

/** What the user was told of and what is still to ring. It fills a column of a height that is given. */
export const InboxBox: FC<InboxBoxProps> = ({ selectedId, onDialogOpen, onClose }) => {
    const [tab, setTab] = useState<InboxTab>('inbox')

    const t = useTranslations('memo')
    const { pages, connection } = useMemoState()
    const { today } = useMemoCalendar()
    const getName = usePageName()
    const { writeTitle, writeDetail } = useNotificationText()
    const { read, archive, complete, snooze } = useNotificationCommands()

    const isComing = tab === 'coming'
    const { data, isError, refetch, hasNextPage, isFetchingNextPage, isFetchNextPageError, fetchNextPage } = useInfiniteQuery({
        ...notificationsQueryOptions(isComing ? 'inbox' : tab),
        staleTime: 0,
    })
    const schedules = useQuery({ ...schedulesQueryOptions(), enabled: isComing, staleTime: 0 })
    const items = data?.pages.flatMap((page) => page.items)
    const unreadCount = data?.pages[0]?.unreadCount ?? 0

    const listScheduleActions = (scheduleId: string): ActionMenuItem[] => [
        { key: 'complete', label: t('reminderComplete'), onSelect: () => void complete(scheduleId) },
        ...SNOOZE_CHOICES.map((choice) => ({
            key: choice,
            label: t(`snooze.${choice}`),
            onSelect: () => void snooze(scheduleId, getSnoozeEnd(choice, new Date())),
        })),
    ]

    const listRequestActions = ({ kind, pageId, data }: MemoNotification): ActionMenuItem[] => {
        const page = pageId === null ? undefined : pages.get(pageId)
        if (kind !== 'access_request' || data.isGranted === true || page === undefined) return []
        const showRequest = () => {
            onClose()
            onDialogOpen({ type: 'share', page, tab: 'people' })
        }
        return [{ key: 'request', label: t('share.requestShow'), onSelect: showRequest }]
    }

    const listActions = (item: MemoNotification): ActionMenuItem[] => {
        const { id, kind, scheduleId, readAt } = item
        const isRead = readAt !== null
        const isArchived = tab === 'archived'
        return [
            ...listRequestActions(item),
            ...(kind === 'reminder' && scheduleId !== null && !isArchived ? listScheduleActions(scheduleId) : []),
            ...(isArchived
                ? []
                : [{ key: 'read', label: t(isRead ? 'notificationUnread' : 'notificationRead'), onSelect: () => void read([id], !isRead) }]),
            { key: 'archive', label: t(isArchived ? 'notificationBack' : 'notificationArchive'), onSelect: () => void archive([id], !isArchived) },
        ]
    }

    const renderMenu = (name: string, actions: readonly ActionMenuItem[]) => (
        <ActionMenu
            trigger={
                <Button
                    type='button'
                    size='bar-icon'
                    variant='ghost'
                    aria-label={t('notificationMenu', { name })}
                    className='h-auto text-muted-foreground'>
                    <Ellipsis aria-hidden='true' />
                </Button>
            }
            items={actions}
        />
    )

    /** An invite waits in the list of what is shared. */
    const getHref = ({ kind, pageId, data }: MemoNotification) => {
        if (kind === 'invite') return createListHref({ type: 'shared' })
        if (kind === 'webhook') return data.webhookId == null ? createSettingsHref('webhooks') : createWebhookHref(data.webhookId)
        if (pageId === null || !pages.has(pageId)) return null
        return data.threadId == null ? createPageHref(pageId, null) : createThreadHref(pageId, null, data.threadId)
    }

    const renderNotification = (item: MemoNotification) => {
        const { id, kind, pageId, readAt, createdAt } = item
        const isUnread = readAt === null
        const href = getHref(item)
        const isSelected = pageId !== null && pageId === selectedId
        const title = writeTitle(item)
        const Icon = kind === null ? Bell : KIND_ICONS[kind]
        const content = (
            <>
                <Icon aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                    <span className='flex min-w-0 items-center gap-1.5'>
                        <span className={cn('truncate text-xs leading-normal', isUnread ? 'font-medium' : 'text-muted-foreground')}>{title}</span>
                        {isUnread ? <span role='img' aria-label={t('notificationIsUnread')} className='size-1.5 shrink-0 bg-primary' /> : null}
                    </span>
                    <span className='truncate text-2xs leading-normal text-muted-foreground'>{writeDetail(item)}</span>
                </span>
                <MemoTime value={createdAt} today={today} />
            </>
        )
        return (
            <li key={id} className={cn(ROW_CLASS, isSelected ? 'bg-foreground/8' : 'bg-card')}>
                {href === null ? (
                    <div className={cn(LINK_CLASS, 'hover:bg-transparent')}>{content}</div>
                ) : (
                    <MemoLink
                        href={href}
                        aria-current={isSelected ? 'true' : undefined}
                        onClick={() => {
                            if (isUnread) void read([id])
                            onClose()
                        }}
                        className={LINK_CLASS}>
                        {content}
                    </MemoLink>
                )}
                {renderMenu(title, listActions(item))}
            </li>
        )
    }

    const renderSchedule = ({ id, kind, pageId, repeat, nextAt }: MemoSchedule) => {
        const page = pages.get(pageId)
        const name = page === undefined ? t('memoUnknownTitle') : getName(page)
        const choice = repeat === null ? null : findRepeatChoice(repeat)
        const rule = choice === null ? t('repeatOther') : t(`repeat.${choice}`)
        const kindName = t(kind === 'template' ? 'scheduleTemplate' : 'reminder')
        const Icon = kind === 'template' ? CopyPlus : AlarmClock
        return (
            <li key={id} className={cn(ROW_CLASS, pageId === selectedId ? 'bg-foreground/8' : 'bg-card')}>
                <MemoLink
                    href={createPageHref(pageId, null)}
                    aria-current={pageId === selectedId ? 'true' : undefined}
                    onClick={onClose}
                    className={LINK_CLASS}>
                    <Icon aria-hidden='true' className='size-4 shrink-0 text-muted-foreground' />
                    <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
                        <span className='truncate text-xs leading-normal font-medium'>{name}</span>
                        <span className='truncate text-2xs leading-normal text-muted-foreground'>
                            {repeat === null ? kindName : `${kindName}, ${rule}`}
                        </span>
                    </span>
                    {nextAt === null ? null : <MemoTime value={nextAt} today={today} isWhole />}
                </MemoLink>
                {kind === 'template' ? <span className='w-3.5 shrink-0' /> : renderMenu(name, listScheduleActions(id))}
            </li>
        )
    }

    const renderEmpty = () => <EmptyState title={t(`inboxEmpty.${tab}`)} description={t('inboxEmptyDescription')} icon={<Inbox />} />

    const renderContent = () => {
        const found = isComing ? schedules.data : items
        if (found === undefined && (isComing ? schedules.isError : isError))
            return (
                <LoadError
                    title={t('inboxFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void (isComing ? schedules.refetch() : refetch())}
                />
            )
        if (found === undefined) return <ListSkeleton label={t('inbox')} variant='double' count={SKELETON_COUNT} />
        if (found.length === 0) return renderEmpty()
        return <ul aria-label={t(`inboxTab.${tab}`)}>{isComing ? schedules.data?.map(renderSchedule) : items?.map(renderNotification)}</ul>
    }

    return (
        <>
            <SegmentedControl
                aria-label={t('inboxTabs')}
                variant='flush'
                isFullWidth
                options={TABS.map((value) => ({ value, label: t(`inboxTab.${value}`) }))}
                value={tab}
                onChange={setTab}
                className='h-9 shrink-0 border-s-0 border-b border-border'
            />
            <VirtualScroll
                key={tab}
                className='isolate flex min-h-0 flex-1 flex-col'
                viewportClassName='relative flex min-h-0 flex-1 flex-col focus-visible:-outline-offset-1'>
                <div className='flex min-w-0 shrink-0 grow flex-col'>
                    {renderContent()}
                    <ListEnd
                        hasNextPage={!isComing && hasNextPage}
                        isFetchingNextPage={isFetchingNextPage}
                        isFetchNextPageError={isFetchNextPageError}
                        onLoadMore={fetchNextPage}
                    />
                </div>
            </VirtualScroll>
            <BottomBar
                status={
                    connection === 'online' ? (
                        <span className='truncate text-2xs leading-normal text-muted-foreground tabular-nums'>
                            {t('inboxUnreadCount', { count: unreadCount })}
                        </span>
                    ) : (
                        <ConnectionStatus />
                    )
                }
                actions={
                    <>
                        <BarButton
                            line='start'
                            label={t('notificationReadAll')}
                            icon={<CheckCheck />}
                            disabled={unreadCount === 0}
                            onClick={() => void read()}
                        />
                        <BarIconButton
                            isWide
                            label={t('notificationSettings')}
                            href={createSettingsHref('notifications')}
                            linkComponent={MemoLink}
                            onClick={onClose}>
                            <Settings2 aria-hidden='true' />
                        </BarIconButton>
                    </>
                }
            />
        </>
    )
}

'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { Ellipsis, MessageCircleQuestionMark, PencilLine, Plus, SlidersHorizontal, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { asksQueryOptions } from '@entities/memo/ask/ask.query'
import type { Ask } from '@entities/memo/ask/ask.schema'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { openHref } from '@features/memo/memo-link/open-href'
import { MemoPane } from '@features/memo/memo-pane/memo-pane'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { useLoadMoreSentinel } from '@shared/hooks/use-load-more-sentinel'
import { useToday } from '@shared/hooks/use-today'
import { AI_SETTINGS_PATH, APP_PATH } from '@shared/memo/constants/site'
import { createAskHref } from '@shared/memo/lib/memo-route'
import { ActionMenu } from '@shared/ui/action-menu'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { EmptyState } from '@shared/ui/empty-state'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'
import { PageBarBack } from '@shared/ui/page-bar-back'
import { ConnectionStatus } from '@widgets/memo/list-pane/connection-status'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type AsksPaneProps = { selectedId: string | null; isSettings: boolean; onDialogOpen: (dialog: MemoDialog) => void }

/** What was asked before, in the place of the list. */
export const AsksPane: FC<AsksPaneProps> = ({ selectedId, isSettings, onDialogOpen }) => {
    const t = useTranslations('memo')
    const today = useToday() ?? ''
    const { connection } = useMemoState()
    const { data, isError, hasNextPage, isFetchingNextPage, refetch, fetchNextPage } = useInfiniteQuery(asksQueryOptions())
    const sentinelRef = useLoadMoreSentinel({ isEnabled: hasNextPage && !isFetchingNextPage && !isError, onLoadMore: () => void fetchNextPage() })

    const asks = data?.pages.flatMap(({ items }) => items)

    const listActions = (ask: Ask): readonly MemoAction[] => [
        { key: 'rename', label: t('rename'), icon: <PencilLine />, onSelect: () => onDialogOpen({ type: 'rename-ask', ask }) },
        {
            key: 'remove',
            label: t('remove'),
            icon: <Trash2 />,
            isDestructive: true,
            onSelect: () => onDialogOpen({ type: 'remove-ask', ask, isOpen: ask.id === selectedId }),
        },
    ]

    const renderRow = (ask: Ask) => {
        const title = ask.title ?? t('askUntitled')

        return (
            <ActionContextMenu key={ask.id} actions={listActions(ask)}>
                <li
                    className={cn(
                        'relative flex h-10 shrink-0 items-stretch border-b border-border transition-colors',
                        ask.id === selectedId ? 'bg-foreground/8' : 'bg-card hover:bg-muted/60',
                    )}>
                    <MemoLink
                        href={createAskHref(ask.id)}
                        aria-current={ask.id === selectedId ? 'page' : undefined}
                        className='flex min-w-0 flex-1 items-center gap-2.5 ps-3.5 pe-1 outline-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset'>
                        <span className='min-w-0 flex-1 truncate text-xs leading-normal font-medium'>{title}</span>
                        <MemoTime value={ask.updatedAt} today={today} />
                    </MemoLink>
                    <ActionMenu
                        trigger={
                            <Button
                                type='button'
                                size='bar-icon'
                                variant='ghost'
                                aria-label={t('askMenu', { name: title })}
                                className='text-muted-foreground'>
                                <Ellipsis aria-hidden='true' />
                            </Button>
                        }
                        items={listActions(ask)}
                    />
                </li>
            </ActionContextMenu>
        )
    }

    const renderContent = () => {
        if (asks === undefined && isError)
            return (
                <LoadError
                    title={t('asksFailed')}
                    description={t('publishLoadFailedDescription')}
                    retryLabel={t('retry')}
                    onRetry={() => void refetch()}
                />
            )
        if (asks === undefined) return <ListSkeleton label={t('ask')} />
        if (asks.length === 0)
            return <EmptyState title={t('asksEmptyTitle')} description={t('asksEmptyDescription')} icon={<MessageCircleQuestionMark />} />
        return <ul aria-label={t('ask')}>{asks.map(renderRow)}</ul>
    }

    return (
        <MemoPane
            label={t('asks')}
            title={t('ask')}
            lead={
                <div className='flex shrink-0 items-stretch md:hidden'>
                    <PageBarBack variant='icon' href={APP_PATH} label={t('backToFolders')} linkComponent={MemoLink} />
                </div>
            }
            end={
                <BarIconButton isWide label={t('askSettings')} href={AI_SETTINGS_PATH} linkComponent={MemoLink} isActive={isSettings}>
                    <SlidersHorizontal aria-hidden='true' />
                </BarIconButton>
            }
            status={connection === 'online' ? null : <ConnectionStatus />}
            actions={
                <BarButton
                    tone='primary'
                    line='none'
                    label={t('askNew')}
                    icon={<Plus />}
                    className='max-md:min-w-28'
                    onClick={() => openHref(createAskHref(crypto.randomUUID()))}
                />
            }>
            {renderContent()}
            {hasNextPage ? <div ref={sentinelRef} aria-hidden='true' className='h-10 shrink-0' /> : null}
        </MemoPane>
    )
}

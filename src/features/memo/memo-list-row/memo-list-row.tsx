'use client'

import { Folder, Lock, SlidersHorizontal, Table2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { isDatabase, isFolder, isSmartFolder } from '@entities/memo/page/page-tree'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { SwipeRow } from '@features/memo/swipe-row/swipe-row'

type MemoListRowProps = {
    page: MemoPage
    /** `null` for what cannot be opened from the list. */
    href: string | null
    title: string
    preview: string
    time: string
    today: string
    isSelected: boolean
    /** Somebody else has changed it since the user last had it open. */
    hasNews?: boolean
    isSwipeOpen: boolean
    /** At most three, for the swipe. */
    actions: readonly MemoAction[]
    /** Without them the menu has the same actions as the swipe. */
    menuActions?: readonly MemoAction[]
    onSwipeOpenChange: (isOpen: boolean) => void
}

const CONTENT_CLASS = 'flex min-w-0 flex-1 flex-col justify-center gap-0.5 px-3.5'

/** One memo of 56px. Its actions are behind a swipe and in the menu of a right click or a long press. */
export const MemoListRow: FC<MemoListRowProps> = ({
    page,
    href,
    title,
    preview,
    time,
    today,
    isSelected,
    hasNews = false,
    isSwipeOpen,
    actions,
    menuActions = actions,
    onSwipeOpenChange,
}) => {
    const t = useTranslations('memo')
    const content = (
        <>
            <span className='flex items-center gap-2'>
                {hasNews ? (
                    <span data-slot='news-dot' className='size-1.5 shrink-0 bg-signal'>
                        <span className='sr-only'>{t('hasNews')}</span>
                    </span>
                ) : null}
                {isFolder(page) ? <Folder aria-hidden='true' className='block size-3.5 shrink-0 text-muted-foreground' /> : null}
                {isDatabase(page) ? <Table2 aria-hidden='true' className='block size-3.5 shrink-0 text-muted-foreground' /> : null}
                {isSmartFolder(page) ? <SlidersHorizontal aria-hidden='true' className='block size-3.5 shrink-0 text-muted-foreground' /> : null}
                {page.encryption === null ? null : <Lock aria-hidden='true' className='block size-3.5 shrink-0 text-muted-foreground' />}
                <span className='min-w-0 flex-1 truncate text-xs leading-normal font-medium text-foreground'>{title}</span>
                <MemoTime value={time} today={today} />
            </span>
            <span className='truncate text-2xs leading-normal text-muted-foreground'>{preview}</span>
        </>
    )

    return (
        <ActionContextMenu actions={menuActions}>
            <li data-slot='memo-list-row' className='flex h-14 shrink-0 items-stretch border-b border-border bg-card'>
                <SwipeRow isOpen={isSwipeOpen} actions={actions} onOpenChange={onSwipeOpenChange}>
                    {href === null ? (
                        <div className={CONTENT_CLASS}>{content}</div>
                    ) : (
                        <MemoLink
                            href={href}
                            draggable={false}
                            aria-current={isSelected ? 'page' : undefined}
                            className={cn(
                                CONTENT_CLASS,
                                'transition-colors outline-none [-webkit-touch-callout:none] focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                                isSelected ? 'bg-foreground/8' : 'hover:bg-muted/60',
                            )}>
                            {content}
                        </MemoLink>
                    )}
                </SwipeRow>
            </li>
        </ActionContextMenu>
    )
}

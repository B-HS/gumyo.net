'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Checkbox } from '@sharpening/core/components/checkbox'

export type ListBarProps = {
    title?: string
    unreadCount?: number
    totalCount: number
    onSelectAll: () => void
    isSelectAllFocused?: boolean
}

/** Head of the message list outside selection mode. Its checkbox starts the selection with every message. */
export const ListBar: FC<ListBarProps> = ({ title, unreadCount = 0, totalCount, onSelectAll, isSelectAllFocused = false }) => {
    const t = useTranslations('mail')

    return (
        <div className='flex h-sub-bar shrink-0 items-stretch border-b border-border bg-background'>
            <label className='flex w-10 shrink-0 items-center justify-center border-e border-border'>
                <Checkbox
                    checked={false}
                    aria-label={t('selectAll')}
                    disabled={totalCount === 0}
                    autoFocus={isSelectAllFocused}
                    onCheckedChange={() => onSelectAll()}
                />
            </label>
            <div className='flex min-w-0 flex-1 items-center gap-2 px-3'>
                {title && <h2 className='min-w-0 truncate text-sm leading-normal font-semibold text-foreground'>{title}</h2>}
                {unreadCount > 0 && (
                    <span className='shrink-0 text-2xs leading-normal text-muted-foreground tabular-nums'>
                        {t('unreadCountShort', { count: unreadCount })}
                    </span>
                )}
            </div>
        </div>
    )
}

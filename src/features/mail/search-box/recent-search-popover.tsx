'use client'

import { Clock, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { PopoverContent } from '@sharpening/core/components/popover'

const RECENT_SEARCH_POPOVER_SIDE_OFFSET_PX = 3

export type RecentSearchPopoverProps = {
    items: string[]
    onSelect: (query: string) => void
    onRemove: (query: string) => void
    onClearAll: () => void
}

/** List of recent searches below the search input. The focus stays in the input when it opens. */
export const RecentSearchPopover: FC<RecentSearchPopoverProps> = ({ items, onSelect, onRemove, onClearAll }) => {
    const t = useTranslations('mail.search')

    return (
        <PopoverContent
            align='start'
            sideOffset={RECENT_SEARCH_POPOVER_SIDE_OFFSET_PX}
            onOpenAutoFocus={(event) => event.preventDefault()}
            className='w-(--radix-popover-trigger-width) min-w-64 p-0'>
            <div className='flex h-8 items-center justify-between border-b border-border ps-3 pe-1'>
                <span className='text-2xs font-medium text-muted-foreground'>{t('recentTitle')}</span>
                <Button type='button' variant='ghost' size='xs' onClick={onClearAll}>
                    {t('recentClearAll')}
                </Button>
            </div>
            <ul className='p-1'>
                {items.map((item) => (
                    <li key={item} className='flex h-7 items-center pointer-coarse:h-11'>
                        <button
                            type='button'
                            onClick={() => onSelect(item)}
                            className='flex h-full min-w-0 flex-1 items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-start text-xs leading-none text-foreground transition-colors hover:bg-muted/60 focus-visible:-outline-offset-1'>
                            <Clock aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                            <span className='min-w-0 truncate leading-normal'>{item}</span>
                        </button>
                        <Button
                            type='button'
                            variant='ghost'
                            size='icon-xs'
                            aria-label={t('recentRemove')}
                            onClick={() => onRemove(item)}
                            className='text-muted-foreground'>
                            <X aria-hidden='true' />
                        </Button>
                    </li>
                ))}
            </ul>
        </PopoverContent>
    )
}

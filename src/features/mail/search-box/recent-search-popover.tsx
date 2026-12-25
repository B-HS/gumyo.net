'use client'

import { Clock, X } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, KeyboardEvent, RefObject } from 'react'
import { Button } from '@sharpening/core/components/button'
import { PopoverContent } from '@sharpening/core/components/popover'

const RECENT_SEARCH_POPOVER_SIDE_OFFSET_PX = 3

const SEARCH_ITEM_SELECTOR = '[data-recent-search]'
const STEP_BY_KEY = new Map([
    ['ArrowDown', 1],
    ['ArrowUp', -1],
])

const listSearchItems = (list: HTMLElement | null) => [...(list?.querySelectorAll<HTMLElement>(SEARCH_ITEM_SELECTOR) ?? [])]

/** Moves the focus to the newest recent search. */
export const focusFirstSearchItem = (list: HTMLElement | null) => listSearchItems(list)[0]?.focus()

export type RecentSearchPopoverProps = {
    listRef: RefObject<HTMLUListElement | null>
    items: string[]
    onSelect: (query: string) => void
    onRemove: (query: string) => void
    onClearAll: () => void
    /** Called when the keyboard leaves the list for the search input. */
    onLeave: () => void
}

/** List of recent searches below the search input. The focus stays in the input when it opens, and the up and down arrows move through the list. */
export const RecentSearchPopover: FC<RecentSearchPopoverProps> = ({ listRef, items, onSelect, onRemove, onClearAll, onLeave }) => {
    const t = useTranslations('mail.search')

    const handleListKeyDown = (event: KeyboardEvent<HTMLUListElement>) => {
        const step = STEP_BY_KEY.get(event.key)
        if (step === undefined || !(event.target instanceof Element)) return
        event.preventDefault()
        const searchItems = listSearchItems(listRef.current)
        const row = event.target.closest('li')
        const nextIndex = searchItems.findIndex((item) => row?.contains(item)) + step
        if (nextIndex < 0) onLeave()
        else searchItems[nextIndex]?.focus()
    }

    return (
        <PopoverContent
            align='start'
            sideOffset={RECENT_SEARCH_POPOVER_SIDE_OFFSET_PX}
            onOpenAutoFocus={(event) => event.preventDefault()}
            onEscapeKeyDown={onLeave}
            className='w-(--radix-popover-trigger-width) min-w-64 p-0'>
            <div className='flex h-8 items-center justify-between border-b border-border ps-3 pe-1'>
                <span className='text-2xs font-medium text-muted-foreground'>{t('recentTitle')}</span>
                <Button type='button' variant='ghost' size='xs' onClick={onClearAll}>
                    {t('recentClearAll')}
                </Button>
            </div>
            <ul ref={listRef} onKeyDown={handleListKeyDown} className='p-1'>
                {items.map((item) => (
                    <li key={item} className='flex h-7 items-center pointer-coarse:h-11'>
                        <button
                            type='button'
                            data-recent-search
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

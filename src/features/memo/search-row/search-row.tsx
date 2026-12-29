import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { HighlightText } from '@shared/ui/highlight-text'

export type SearchOptionProps = { id: string; isActive: boolean; onHover: () => void; onSelect: () => void }

type SearchRowProps = SearchOptionProps & {
    icon: ReactNode
    title: string
    place?: string
    text?: string
    time?: string
    today: string
    words: string
}
type SearchCommandProps = SearchOptionProps & { icon: ReactNode; label: string; shortcut?: string }

const createOptionProps = ({ id, isActive, onHover, onSelect }: SearchOptionProps) =>
    ({
        id,
        'role': 'option',
        'aria-selected': isActive,
        'onPointerMove': () => !isActive && onHover(),
        'onMouseDown': (event: { preventDefault: () => void }) => event.preventDefault(),
        'onClick': onSelect,
    }) as const

/** A memo or a folder that was found. */
export const SearchRow: FC<SearchRowProps> = ({ icon, title, place, text, time, today, words, ...option }) => (
    <div
        {...createOptionProps(option)}
        data-slot='search-row'
        className={cn(
            'flex h-14 cursor-default items-center gap-2.5 border-b border-border px-3.5 select-none [&>svg]:block [&>svg]:size-4 [&>svg]:shrink-0 [&>svg]:text-muted-foreground',
            option.isActive && 'bg-muted',
        )}>
        {icon}
        <span className='flex min-w-0 flex-1 flex-col gap-0.5'>
            <span className='flex items-center gap-2'>
                <span className='truncate text-xs leading-normal font-medium'>
                    <HighlightText text={title} query={words} />
                </span>
                <span className='min-w-0 flex-1 truncate text-2xs leading-normal text-muted-foreground'>{place}</span>
                {time === undefined ? null : <MemoTime value={time} today={today} />}
            </span>
            {text === undefined ? null : (
                <span className='truncate text-2xs leading-normal text-muted-foreground'>
                    <HighlightText text={text} query={words} />
                </span>
            )}
        </span>
    </div>
)

/** Something that the search can do. */
export const SearchCommand: FC<SearchCommandProps> = ({ icon, label, shortcut, ...option }) => (
    <div
        {...createOptionProps(option)}
        data-slot='search-command'
        className={cn(
            'flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none select-none [&>svg]:block [&>svg]:size-3.5 [&>svg]:shrink-0 [&>svg]:text-muted-foreground',
            option.isActive && 'bg-muted',
        )}>
        {icon}
        <span className='min-w-0 truncate leading-normal'>{label}</span>
        {shortcut === undefined ? null : (
            <span aria-hidden='true' className='ms-auto shrink-0 font-mono text-3xs tracking-widest text-muted-foreground pointer-coarse:hidden'>
                {shortcut}
            </span>
        )}
    </div>
)

import type { LucideIcon } from 'lucide-react'
import { type FC, Fragment } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type Suggestion = { id: string; label: string; Icon: LucideIcon; mark?: string; group?: string }

type SuggestionListProps = {
    id?: string
    label: string
    items: readonly Suggestion[]
    activeIndex: number
    onActiveChange: (index: number) => void
    onSelect: (item: Suggestion) => void
}

/** Suggestions for what is being typed. The focus stays in the text. */
export const SuggestionList: FC<SuggestionListProps> = ({ id, label, items, activeIndex, onActiveChange, onSelect }) => (
    <div id={id} role='listbox' aria-label={label}>
        {items.map((item, index) => (
            <Fragment key={item.id}>
                {item.group !== undefined && item.group !== items[index - 1]?.group ? (
                    <div
                        role='presentation'
                        className={cn(
                            'flex h-7 items-center px-2 text-2xs text-muted-foreground',
                            index > 0 && '-mx-1 mt-1 border-t border-border px-3',
                        )}>
                        {item.group}
                    </div>
                ) : null}
                <div
                    role='option'
                    id={id === undefined ? undefined : `${id}-${index}`}
                    aria-selected={index === activeIndex}
                    ref={index === activeIndex ? (element) => element?.scrollIntoView({ block: 'nearest' }) : undefined}
                    onPointerMove={() => index !== activeIndex && onActiveChange(index)}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => onSelect(item)}
                    className={cn(
                        'flex h-7 cursor-default items-center gap-2 rounded-[var(--sp-radius-control)] px-2 text-xs leading-none select-none',
                        index === activeIndex && 'bg-muted',
                    )}>
                    <item.Icon aria-hidden='true' className='size-3.5 shrink-0 text-muted-foreground' />
                    <span className='min-w-0 truncate leading-normal'>{item.label}</span>
                    <span aria-hidden='true' className='ms-auto font-mono text-3xs tracking-widest text-muted-foreground'>
                        {item.mark}
                    </span>
                </div>
            </Fragment>
        ))}
    </div>
)

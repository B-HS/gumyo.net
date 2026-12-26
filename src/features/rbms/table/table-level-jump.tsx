import { useTranslations } from 'next-intl'
import type { FC, MouseEvent } from 'react'
import { Button } from '@sharpening/core/components/button'

export type TableLevelJumpItem = { anchorId: string; label: string; isAvailable: boolean }
export type TableLevelJumpProps = { items: readonly TableLevelJumpItem[]; onJump: (anchorId: string) => void }

/** Links to the levels of the page. A plain press is left to `onJump`. A level that the filter hides cannot be pressed. */
export const TableLevelJump: FC<TableLevelJumpProps> = ({ items, onJump }) => {
    const t = useTranslations('pages.table')

    const handleClick = (event: MouseEvent<HTMLAnchorElement>, anchorId: string) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return

        event.preventDefault()
        onJump(anchorId)
    }

    return (
        <nav data-slot='table-level-jump' aria-label={t('levelJump')} className='min-w-0 shrink-0 border-b border-border bg-background'>
            <ul className='flex min-w-0 gap-1 overflow-x-auto px-3.5 py-2 md:flex-wrap md:overflow-visible'>
                {items.map(({ anchorId, label, isAvailable }) => (
                    <li key={anchorId} className='shrink-0'>
                        {isAvailable ? (
                            <Button asChild variant='outline' size='sm' className='min-w-10 px-2 tabular-nums md:min-w-9 md:px-1.5'>
                                <a href={`#${anchorId}`} onClick={(event) => handleClick(event, anchorId)}>
                                    {label}
                                </a>
                            </Button>
                        ) : (
                            <span
                                aria-disabled='true'
                                className='flex h-7 min-w-10 items-center justify-center rounded-[var(--sp-radius-control)] border border-dashed border-border px-2 text-2xs font-medium text-muted-foreground/60 tabular-nums md:min-w-9 md:px-1.5'>
                                {label}
                            </span>
                        )}
                    </li>
                ))}
            </ul>
        </nav>
    )
}

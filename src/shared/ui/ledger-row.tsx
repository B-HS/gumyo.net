import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { Typography } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { formatKstDateTime } from '@shared/lib/date'
import { isDateOnly } from '@shared/lib/date-only'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LIST_ROW_HEIGHT } from '@shared/ui/list-row-height.constant'
import { LIST_ROW_LINK_CLASS, LIST_ROW_LINK_TITLE_SEPARATOR, LIST_ROW_SLOT_CLASS } from '@shared/ui/list-row-link.constant'
import { Timestamp } from '@shared/ui/timestamp'

export type LedgerRowProps = {
    href: string
    title: string
    /** Language of the title, for a list whose titles are not all in the language of the page. */
    titleLang?: string
    /** `null` keeps the date column empty. */
    publishedAt: string | null
    /** Replaces the date, for a row such as a period. The column is 128px in a narrow row and 160px in a wide one. */
    dateSlot?: ReactNode
    hasTime?: boolean
    excerpt?: string
    /** Keeps the row 56px in a wide column. Set it on every row of a list that has excerpts, also on rows without one. */
    hasExcerptLine?: boolean
    badges?: ReactNode
    /** Pass `null` on a row without it, so that its column stays empty and the titles line up. Leave it out when no row of the list has it. */
    meta?: ReactNode
    metaPlacement?: 'before-title' | 'after-title'
    narrowCount?: ReactNode
    cells?: ReactNode
    action?: ReactNode
    isNotice?: boolean
    isRead?: boolean
    headingTag?: 'h2' | 'h3'
    prefetch?: boolean
    onClick?: () => void
    linkComponent?: LinkComponentType
    className?: string
}

const META_PLACEMENT_CLASS = {
    'before-title': '@min-[48rem]/ledger:w-32 @min-[48rem]/ledger:text-xs',
    'after-title': '@min-[48rem]/ledger:w-28',
} as const

const DATE_COLUMN = {
    DATE: { grid: 'grid-cols-[minmax(0,1fr)_--spacing(20)]', width: 'w-20' },
    DATE_TIME: { grid: 'grid-cols-[minmax(0,1fr)_--spacing(28)]', width: 'w-28' },
    SLOT: { grid: 'grid-cols-[minmax(0,1fr)_--spacing(32)]', width: 'w-32 @min-[48rem]/ledger:w-40' },
} as const

const getDateColumn = ({ dateSlot, hasTime }: Pick<LedgerRowProps, 'dateSlot' | 'hasTime'>) => {
    if (dateSlot) return DATE_COLUMN.SLOT
    return hasTime ? DATE_COLUMN.DATE_TIME : DATE_COLUMN.DATE
}

export const LedgerRow: FC<LedgerRowProps> = ({
    href,
    title,
    titleLang,
    publishedAt,
    dateSlot,
    hasTime = false,
    excerpt,
    hasExcerptLine = false,
    badges,
    meta,
    metaPlacement = 'before-title',
    narrowCount,
    cells,
    action,
    isNotice = false,
    isRead = false,
    headingTag: Heading = 'h2',
    prefetch,
    onClick,
    linkComponent: LinkComponent = Link,
    className,
}) => {
    const dateColumn = getDateColumn({ dateSlot, hasTime })
    const hasHiddenTime = publishedAt !== null && !dateSlot && !hasTime && !isDateOnly(publishedAt)
    const hiddenTime = hasHiddenTime ? formatKstDateTime(publishedAt) : undefined
    const dateCellClass = cn('col-start-2 row-start-1 text-end @min-[48rem]/ledger:text-start', dateColumn.width, !meta && 'row-span-2')
    const dateCell =
        publishedAt === null ? (
            <div aria-hidden='true' className={cn('hidden shrink-0 @min-[48rem]/ledger:block', dateColumn.width)} />
        ) : (
            <Timestamp value={publishedAt} format={hasTime ? 'dateTime' : 'date'} className={dateCellClass} />
        )
    const emptyMetaCell =
        meta === null ? (
            <div aria-hidden='true' className={cn('hidden shrink-0 @min-[48rem]/ledger:block', META_PLACEMENT_CLASS['before-title'])} />
        ) : null
    const metaCell = meta ? (
        <div
            className={cn(
                'col-start-2 row-start-2 flex min-w-0 items-center justify-end gap-1.5 text-2xs text-muted-foreground @min-[48rem]/ledger:shrink-0 @min-[48rem]/ledger:justify-start',
                META_PLACEMENT_CLASS[metaPlacement],
                LIST_ROW_SLOT_CLASS,
            )}>
            {typeof meta === 'string' ? <span className='min-w-0 truncate leading-normal'>{meta}</span> : meta}
        </div>
    ) : null

    return (
        <li
            data-slot='ledger-row'
            className={cn(
                'relative flex border-b border-border bg-card transition-colors duration-150 ease-standard hover:bg-[color-mix(in_oklab,var(--sp-muted)_35%,var(--sp-card))]',
                hasExcerptLine ? LIST_ROW_HEIGHT.DOUBLE : LIST_ROW_HEIGHT.LEDGER_SINGLE,
                isNotice && 'bg-[color-mix(in_oklab,var(--sp-muted)_25%,var(--sp-card))]',
                className,
            )}>
            <div className={cn('flex min-w-0 flex-1 items-center ps-3.5', !action && 'pe-3.5')}>
                <div
                    className={cn(
                        'grid min-w-0 flex-1 items-center gap-x-3 @min-[48rem]/ledger:flex @min-[48rem]/ledger:items-baseline @min-[48rem]/ledger:gap-x-4',
                        dateColumn.grid,
                    )}>
                    {dateSlot ? (
                        <div className={cn('shrink-0 font-mono text-2xs text-muted-foreground tabular-nums', dateCellClass)}>{dateSlot}</div>
                    ) : (
                        dateCell
                    )}
                    {metaPlacement === 'before-title' && (metaCell ?? emptyMetaCell)}
                    <div
                        className={cn(
                            'col-start-1 row-span-2 row-start-1 flex min-w-0 items-center gap-3 @min-[48rem]/ledger:block @min-[48rem]/ledger:flex-1',
                            hasExcerptLine && '@min-[104rem]/ledger:flex @min-[104rem]/ledger:items-baseline @min-[104rem]/ledger:gap-x-4',
                        )}>
                        <Typography
                            asChild
                            variant='h3'
                            className={cn(
                                'flex min-w-0 flex-1 items-center gap-2',
                                hasExcerptLine && '@min-[104rem]/ledger:w-112 @min-[104rem]/ledger:flex-none',
                            )}>
                            <Heading>
                                {badges}
                                <LinkComponent
                                    href={href}
                                    lang={titleLang}
                                    title={hiddenTime ? [title, hiddenTime].join(LIST_ROW_LINK_TITLE_SEPARATOR) : title}
                                    aria-description={hiddenTime}
                                    prefetch={prefetch}
                                    onClick={onClick}
                                    className={cn(
                                        'min-w-0 @min-[48rem]/ledger:truncate @max-[48rem]/ledger:line-clamp-2',
                                        LIST_ROW_LINK_CLASS,
                                        isRead && 'font-normal text-muted-foreground',
                                    )}>
                                    {title}
                                </LinkComponent>
                            </Heading>
                        </Typography>
                        {hasExcerptLine && excerpt ? (
                            <p className='hidden truncate text-xs leading-normal text-muted-foreground @min-[48rem]/ledger:block @min-[104rem]/ledger:-my-2.5 @min-[104rem]/ledger:line-clamp-2 @min-[104rem]/ledger:flex-1 @min-[104rem]/ledger:self-center @min-[104rem]/ledger:whitespace-normal'>
                                {excerpt}
                            </p>
                        ) : null}
                        {narrowCount ? <div className='shrink-0 @min-[48rem]/ledger:hidden'>{narrowCount}</div> : null}
                    </div>
                    {metaPlacement === 'after-title' && metaCell}
                    {cells ? (
                        <div className={cn('hidden shrink-0 items-baseline gap-x-4 @min-[48rem]/ledger:flex', LIST_ROW_SLOT_CLASS)}>{cells}</div>
                    ) : null}
                </div>
            </div>
            {action ? <div className='relative z-10 flex shrink-0'>{action}</div> : null}
        </li>
    )
}

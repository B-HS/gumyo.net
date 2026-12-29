'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { createBlockRows } from '@entities/memo/body/body-rows'
import { memoBlocksQueryOptions } from '@entities/memo/body/body.query'
import type { MemoProperty, OptionColor } from '@entities/memo/database/database.schema'
import { readRowValue } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { BlockView } from '@features/memo/block-view/block-view'
import { ValueView } from '@features/memo/database/value-view'
import { ROW_COLOR_CLASS } from '@features/memo/database-view/row-color.constant'
import { ActionContextMenu } from '@features/memo/memo-action/action-context-menu'
import type { MemoAction } from '@features/memo/memo-action/memo-action.type'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { usePageName } from '@features/memo/memo-store/use-page-name'
import { MemoTime } from '@features/memo/memo-time/memo-time'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { useToday } from '@shared/hooks/use-today'
import { ListSkeleton } from '@shared/ui/list-skeleton'

type DatabaseFeedProps = {
    label: string
    rows: readonly MemoPage[]
    properties: readonly MemoProperty[]
    openedRowId: string | null
    getRowHref: (rowId: string) => string
    listRowActions: (row: MemoPage) => readonly MemoAction[]
    findColor: (row: MemoPage) => OptionColor | null
}

const SHOWN_BLOCKS = 24
const NOTE_CLASS = 'text-xs leading-5 text-muted-foreground'

/** The beginning of a text. It is read once it comes onto the screen, and again only when it has changed. */
const FeedText: FC<{ page: MemoPage; href: string }> = ({ page, href }) => {
    const t = useTranslations('memo')
    const getName = usePageName()
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const isWritten = page.documentRevision !== null
    const { data, isError } = useQuery({
        ...memoBlocksQueryOptions(page.id, page.documentRevision ?? 0),
        enabled: hasBeenSeen && isWritten && page.encryption === null,
    })

    const renderText = () => {
        if (page.encryption !== null) return <p className={NOTE_CLASS}>{t('feed.locked')}</p>
        if (!isWritten) return <p className={NOTE_CLASS}>{t('feed.empty')}</p>
        if (isError && data === undefined) return <p className={NOTE_CLASS}>{t('feed.offline')}</p>
        if (data === undefined) return <ListSkeleton label={t('feed.loading', { name: getName(page) })} count={2} />
        const rows = createBlockRows(data)
        if (rows.length === 0) return <p className={NOTE_CLASS}>{t('feed.empty')}</p>
        return (
            <>
                <div className='flex flex-col gap-1.5'>
                    {rows.slice(0, SHOWN_BLOCKS).map((row) => (
                        <BlockView
                            key={row.block.id}
                            row={row}
                            checkboxLabel={t('checked', { text: row.block.text || t('checkedEmpty') })}
                            unsupportedLabel={t('feed.block')}
                        />
                    ))}
                </div>
                {rows.length > SHOWN_BLOCKS ? (
                    <MemoLink href={href} className='w-fit text-xs font-medium underline-offset-2 hover:underline focus-visible:underline'>
                        {t('feed.open')}
                    </MemoLink>
                ) : null}
            </>
        )
    }

    return (
        <div ref={ref} className='flex min-h-6 min-w-0 flex-col gap-3'>
            {renderText()}
        </div>
    )
}

/** The rows of a view one below the other, with what is written in them. */
export const DatabaseFeed: FC<DatabaseFeedProps> = ({ label, rows, properties, openedRowId, getRowHref, listRowActions, findColor }) => {
    const today = useToday() ?? ''
    const getName = usePageName()

    return (
        <ul aria-label={label} className='mx-auto flex w-full max-w-3xl shrink-0 flex-col gap-4 p-4 md:p-5'>
            {rows.map((page) => {
                const color = findColor(page)
                const values = properties.flatMap((property) => {
                    const value = readRowValue(page, property)
                    return value === null ? [] : [{ property, value }]
                })
                return (
                    <ActionContextMenu key={page.id} actions={listRowActions(page)}>
                        <li>
                            <article
                                aria-label={getName(page)}
                                className={cn('flex min-w-0 flex-col border border-border bg-card', page.id === openedRowId && 'border-foreground')}>
                                <header
                                    className={cn(
                                        'flex flex-col gap-1.5 border-b border-border px-4 py-3',
                                        color !== null && ROW_COLOR_CLASS[color],
                                    )}>
                                    <div className='flex min-w-0 items-baseline justify-between gap-3'>
                                        <h3 className='min-w-0 text-sm leading-normal font-semibold wrap-anywhere'>
                                            <MemoLink
                                                href={getRowHref(page.id)}
                                                className={cn(
                                                    'underline-offset-2 outline-none hover:underline focus-visible:underline',
                                                    page.title === '' && 'text-muted-foreground',
                                                )}>
                                                {getName(page)}
                                            </MemoLink>
                                        </h3>
                                        <MemoTime value={page.updatedAt} today={today} />
                                    </div>
                                    {values.length === 0 ? null : (
                                        <div className='flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5 text-2xs text-muted-foreground'>
                                            {values.map(({ property, value }) => (
                                                <span key={property.id} className='flex max-w-full min-w-0 items-center gap-1.5'>
                                                    <span className='sr-only'>{property.name}</span>
                                                    <ValueView property={property} value={value} isWrapped />
                                                    {property.type === 'checkbox' ? <span aria-hidden='true'>{property.name}</span> : null}
                                                </span>
                                            ))}
                                        </div>
                                    )}
                                </header>
                                <div className='px-4 py-3'>
                                    <FeedText page={page} href={getRowHref(page.id)} />
                                </div>
                            </article>
                        </li>
                    </ActionContextMenu>
                )
            })}
        </ul>
    )
}

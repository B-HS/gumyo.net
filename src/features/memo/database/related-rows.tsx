'use client'

import { useInfiniteQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { relatedRowsQueryOptions } from '@entities/memo/database/hub-values.query'
import { RELATED_SHOWN, readRelatedIds } from '@entities/memo/database/row-value'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { RowChip } from '@features/memo/database/row-chip'
import { useValueText } from '@features/memo/database/use-value-text'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { createDatabaseHref } from '@shared/memo/lib/memo-route'

type RelatedRowsProps = {
    /** As the hub has it, with the rows in the trash as well. */
    page: MemoPage
    propertyId: string
    ids: readonly string[]
}

/** The rows that a relation leads to, each a link. When there are more than the row knows of, a press asks the hub for the rest. */
export const RelatedRows: FC<RelatedRowsProps> = ({ page, propertyId, ids }) => {
    const [showsAll, setShowsAll] = useState(false)

    const t = useTranslations('memo.database')
    const { writePage } = useValueText()
    const { data, isFetching, isError, hasNextPage, fetchNextPage, refetch } = useInfiniteQuery({
        ...relatedRowsQueryOptions(page.id, propertyId, page.seq),
        enabled: showsAll,
    })

    const isCut = readRelatedIds(page.values[propertyId] ?? null).length >= RELATED_SHOWN
    const found = data?.pages.flatMap(({ items }) => items)
    const rows = found?.map(({ id, title }) => ({ id, name: title === '' ? writePage(id) : title })) ?? ids.map((id) => ({ id, name: writePage(id) }))

    const handleMore = () => {
        if (isError) void refetch()
        else if (showsAll) void fetchNextPage()
        else setShowsAll(true)
    }

    return (
        <div className='flex min-w-0 flex-1 flex-col items-start gap-1'>
            <ul className='flex w-full min-w-0 flex-wrap gap-1'>
                {rows.map(({ id, name }) => (
                    <li key={id} className='flex max-w-full min-w-0'>
                        <MemoLink
                            href={createDatabaseHref(id)}
                            className='flex max-w-full min-w-0 outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring'>
                            <RowChip name={name} className='max-w-full' />
                        </MemoLink>
                    </li>
                ))}
            </ul>
            {isCut && (found === undefined || hasNextPage) ? (
                <Button type='button' variant='ghost' size='xs' disabled={isFetching} onClick={handleMore} className='text-muted-foreground'>
                    {t(isError ? 'relatedFailed' : 'relatedMore')}
                </Button>
            ) : null}
        </div>
    )
}

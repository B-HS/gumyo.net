'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { memoComparisonQueryOptions } from '@features/memo/body-compare/comparison.query'

type LineCountsProps = { pageId: string; versionId: string; earlierId: string | null }

/** How many lines a version has added and removed, once somebody has looked at it. The hub does not count them. */
export const LineCounts: FC<LineCountsProps> = ({ pageId, versionId, earlierId }) => {
    const t = useTranslations('memo')
    const { data } = useQuery({ ...memoComparisonQueryOptions(pageId, versionId, earlierId), enabled: false })
    if (!data || data.addedLines + data.removedLines === 0) return null

    const { addedLines, removedLines } = data
    return (
        <span aria-label={t('versionChanges', { added: addedLines, removed: removedLines })} className='shrink-0 font-mono tabular-nums'>
            {[addedLines > 0 ? `+${addedLines}` : '', removedLines > 0 ? `-${removedLines}` : ''].filter(Boolean).join(' ')}
        </span>
    )
}

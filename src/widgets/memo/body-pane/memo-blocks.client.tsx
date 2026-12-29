'use client'

import { useQuery } from '@tanstack/react-query'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { memoBlocksQueryOptions } from '@entities/memo/body/body.query'
import type { MemoBlock } from '@entities/memo/body/body.schema'
import { createBlockRows } from '@entities/memo/body/body-rows'
import type { MemoPage } from '@entities/memo/page/page.schema'
import { BlockView } from '@features/memo/block-view/block-view'
import { ListSkeleton } from '@shared/ui/list-skeleton'
import { LoadError } from '@shared/ui/load-error'

type MemoBlocksProps = { page: MemoPage }

const SKELETON_COUNT = 4

/** The text of a memo as the hub reads it, for one that the editor of this screen is too old for. */
export const MemoBlocks: FC<MemoBlocksProps> = ({ page: { id, documentRevision } }) => {
    const t = useTranslations('memo')
    const hasText = documentRevision !== null
    const { data: blocks, isError, refetch } = useQuery({ ...memoBlocksQueryOptions(id, documentRevision ?? 0), enabled: hasText })

    const getCheckboxLabel = ({ text }: MemoBlock) => t('checked', { text: text || t('checkedEmpty') })

    if (!hasText || blocks?.length === 0) return <p className='text-sm leading-6 text-muted-foreground'>{t('bodyEmpty')}</p>
    if (blocks === undefined && isError)
        return (
            <LoadError
                title={t('bodyFailed')}
                description={t('loadFailedDescription')}
                retryLabel={t('retry')}
                onRetry={() => refetch()}
                className='p-0'
            />
        )
    if (blocks === undefined) return <ListSkeleton label={t('bodyLabel')} count={SKELETON_COUNT} />

    return (
        <div className='flex flex-col gap-1.5'>
            {createBlockRows(blocks).map((row) => (
                <BlockView key={row.block.id} row={row} checkboxLabel={getCheckboxLabel(row.block)} unsupportedLabel={t('blockUnsupported')} />
            ))}
        </div>
    )
}

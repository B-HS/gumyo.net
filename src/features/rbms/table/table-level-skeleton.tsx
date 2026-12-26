import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { LoadingRegion } from '@shared/ui/loading-region'

export type TableLevelSkeletonProps = { levels: readonly { label: string; count: number }[] }

const PREVIEW_CARD_COUNT = 12

/** The bars of a difficulty table and the shape of its first cards, while the records of the player are read. */
export const TableLevelSkeleton: FC<TableLevelSkeletonProps> = ({ levels }) => {
    const t = useTranslations('pages')

    return (
        <LoadingRegion label={t('table.loading')}>
            <div className='flex h-9 items-center gap-2 border-b border-border bg-card px-3.5'>
                <Skeleton className='h-4 w-56' />
                <Skeleton className='hidden h-4 w-48 md:block' />
            </div>
            {levels.map(({ label, count }, index) => (
                <div key={label} className='min-w-0'>
                    <div className='flex h-(--rbms-level-header-height) items-center gap-3 border-b border-border bg-muted px-3.5'>
                        <span className='max-w-40 min-w-12 truncate text-xs leading-normal font-semibold tabular-nums'>{label}</span>
                        <span className='ms-auto shrink-0 text-2xs text-muted-foreground tabular-nums'>{t('shared.songCount', { count })}</span>
                    </div>
                    {index === 0 ? (
                        <div className='grid grid-cols-2 gap-px border-b border-border bg-border sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6'>
                            {Array.from({ length: Math.min(count, PREVIEW_CARD_COUNT) }, (_, cardIndex) => (
                                <div key={cardIndex} className='flex h-14 flex-col justify-between bg-card py-2 ps-3 pe-1.5'>
                                    <Skeleton className='h-3 w-4/5' />
                                    <Skeleton className='h-3 w-1/2' />
                                </div>
                            ))}
                        </div>
                    ) : null}
                </div>
            ))}
        </LoadingRegion>
    )
}

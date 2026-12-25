import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { CheckerRecordsSkeleton } from '@features/iidx-rank/checker-skeleton/checker-records-skeleton'
import { FactList } from '@shared/ui/fact-list'
import { SectionBar } from '@shared/ui/section-bar'

const createSkeletonFact = (id: string, label: string) => ({
    id,
    label,
    value: <Skeleton className='ms-auto h-3 w-16 bg-sidebar-accent' />,
    isControl: true,
})

export const CheckerSidebarSkeleton: FC = () => {
    const t = useTranslations('checker')

    return (
        <div role='group' aria-label={t('loadingSidebar')} aria-busy='true' className='min-w-0 bg-sidebar'>
            <SectionBar variant='rail' title={t('sourceTitle')} />
            <div className='border-b border-border'>
                <FactList
                    variant='rail'
                    items={[
                        createSkeletonFact('updated', t('sourceUpdatedAt')),
                        createSkeletonFact('fetched', t('sourceFetchedAt')),
                        createSkeletonFact('count', t('sourceCount')),
                    ]}
                />
            </div>
            <div className='flex h-9 items-center justify-center border-b border-border'>
                <Skeleton className='h-3 w-24 bg-sidebar-accent' />
            </div>
            <SectionBar variant='rail' title={t('summaryTitle')} />
            <div className='border-b border-border p-3.5'>
                <CheckerRecordsSkeleton />
            </div>
            <FactList variant='rail' items={[createSkeletonFact('personal', t('personalCharts'))]} />
        </div>
    )
}

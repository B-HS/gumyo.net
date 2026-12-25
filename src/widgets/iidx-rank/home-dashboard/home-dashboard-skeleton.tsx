import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import {
    DASHBOARD_GRID_CLASS_NAME,
    DASHBOARD_PANEL_SKELETON_CLASS_NAME,
    DASHBOARD_WIDE_PANEL_CLASS_NAME,
} from '@shared/iidx-rank/constants/dashboard'
import { LoadingRegion } from '@shared/ui/loading-region'

const SKELETON_PANELS = [
    { id: 'profile', isWide: false },
    { id: 'radar', isWide: false },
    { id: 'lamp', isWide: false },
    { id: 'rank', isWide: false },
    { id: 'recent', isWide: true },
    { id: 'board', isWide: true },
] as const

export const HomeDashboardSkeleton: FC = () => {
    const t = useTranslations('home')

    return (
        <LoadingRegion label={t('loading')} className={DASHBOARD_GRID_CLASS_NAME}>
            {SKELETON_PANELS.map(({ id, isWide }) => (
                <div
                    key={id}
                    aria-hidden='true'
                    className={cn('flex min-w-0 flex-col bg-card', DASHBOARD_PANEL_SKELETON_CLASS_NAME, isWide && DASHBOARD_WIDE_PANEL_CLASS_NAME)}>
                    <div className='flex h-9 shrink-0 items-center border-b border-border px-3.5'>
                        <Skeleton className='h-4 w-24' />
                    </div>
                    <div className='flex min-h-0 flex-1 flex-col p-3.5'>
                        <Skeleton className='min-h-0 flex-1' />
                    </div>
                </div>
            ))}
        </LoadingRegion>
    )
}

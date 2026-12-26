import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { cn } from '@sharpening/core/lib/cn'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { LoadingRegion } from '@shared/ui/loading-region'

const PLACEHOLDERS = [
    { id: 'lead', className: DASHBOARD_WIDE_PANEL_CLASS_NAME },
    { id: 'first', className: undefined },
    { id: 'second', className: undefined },
    { id: 'trail', className: DASHBOARD_WIDE_PANEL_CLASS_NAME },
]

/** Four blank panels that fit the home of a member and of a visitor alike. */
export const HomeSkeleton: FC = () => {
    const t = useTranslations('pages.shared')

    return PLACEHOLDERS.map(({ id, className }) => (
        <LoadingRegion key={id} label={t('loading')} className={cn('flex min-h-48 flex-col bg-card p-3.5', className)}>
            <Skeleton className='min-h-0 flex-1' />
        </LoadingRegion>
    ))
}

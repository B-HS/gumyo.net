import { useTranslations } from 'next-intl'
import { type FC, Suspense } from 'react'
import { Skeleton } from '@sharpening/core/components/skeleton'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { DASHBOARD_FILL_PANEL_CLASS_NAME, DASHBOARD_FULL_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'
import { LoadingRegion } from '@shared/ui/loading-region'
import { GuestHomeData } from '@widgets/rbms/home/guest-home-data'
import { GuestIntroPanel } from '@widgets/rbms/home/guest-intro-panel'

export const GuestHome: FC = () => {
    const t = useTranslations('pages.route.home')

    return (
        <>
            <GuestIntroPanel />
            <Suspense
                fallback={
                    <>
                        <DashboardPanel title={t('serverStatus')} className={DASHBOARD_FILL_PANEL_CLASS_NAME}>
                            <LoadingRegion label={t('serverStatusLoading')} className='flex min-h-24 flex-1 flex-col p-3.5'>
                                <Skeleton className='min-h-0 flex-1' />
                            </LoadingRegion>
                        </DashboardPanel>
                        <DashboardPanel title={t('recentActivity')} className={DASHBOARD_FULL_PANEL_CLASS_NAME}>
                            <LoadingRegion label={t('recentActivityLoading')} className='flex min-h-64 flex-1 flex-col p-3.5'>
                                <Skeleton className='min-h-0 flex-1' />
                            </LoadingRegion>
                        </DashboardPanel>
                    </>
                }>
                <GuestHomeData />
            </Suspense>
        </>
    )
}

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DashboardPanel } from '@features/rbms/dashboard/dashboard-panel'
import { Link } from '@shared/i18n/navigation'
import { DASHBOARD_WIDE_PANEL_CLASS_NAME } from '@shared/rbms/constants/dashboard'

const HIGHLIGHT_KEYS = ['scores', 'rivals', 'sync'] as const

export const GuestIntroPanel: FC = () => {
    const t = useTranslations('browse.home.intro')

    return (
        <DashboardPanel title={t('title')} className={DASHBOARD_WIDE_PANEL_CLASS_NAME} contentClassName='gap-3 p-3.5'>
            <p className='text-xs leading-5 break-keep'>{t('description')}</p>
            <ul className='flex list-disc flex-col gap-1 ps-4 text-xs leading-5 break-keep text-muted-foreground'>
                {HIGHLIGHT_KEYS.map((key) => (
                    <li key={key}>{t(`highlights.${key}`)}</li>
                ))}
            </ul>
            <div className='mt-auto flex flex-wrap gap-1.5'>
                <Button asChild size='sm'>
                    <Link href='/guide'>{t('guideLink')}</Link>
                </Button>
                <Button asChild variant='outline' size='sm'>
                    <Link href='/tables/insane1'>{t('insaneLink')}</Link>
                </Button>
                <Button asChild variant='outline' size='sm'>
                    <Link href='/search'>{t('searchLink')}</Link>
                </Button>
            </div>
        </DashboardPanel>
    )
}

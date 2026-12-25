'use client'

import { LogIn } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DashboardPanel } from '@features/iidx-rank/dashboard-panel/dashboard-panel'
import { ExtensionStoreLink } from '@features/iidx-rank/extension-store-link/extension-store-link'
import { Link } from '@shared/i18n/navigation'
import { AuthDialog } from '@widgets/iidx-rank/auth/auth-dialog'

const FEATURE_KEYS = ['guestFeatureTable', 'guestFeatureRecords', 'guestFeatureImport'] as const
const STORE_LINK_CLASS_NAME =
    'text-foreground underline decoration-border underline-offset-4 transition-colors hover:decoration-foreground [&_svg]:ml-0.5 [&_svg]:inline [&_svg]:size-3 [&_svg]:align-[-0.125em]'

export const HomeGuestIntroPanel: FC = () => {
    const t = useTranslations('home')

    return (
        <DashboardPanel title={t('guestIntroTitle')} contentClassName='justify-between gap-3'>
            <div className='grid min-w-0 gap-2'>
                <p className='text-xs text-pretty'>{t('guestIntroDescription')}</p>
                <ul className='grid min-w-0 gap-1 text-xs text-muted-foreground'>
                    {FEATURE_KEYS.map((key) => (
                        <li key={key} className='flex min-w-0 gap-1.5'>
                            <span aria-hidden='true' className='mt-1.5 size-1 shrink-0 bg-muted-foreground' />
                            <span className='min-w-0'>
                                {t.rich(key, {
                                    store: (chunks) => <ExtensionStoreLink className={STORE_LINK_CLASS_NAME}>{chunks}</ExtensionStoreLink>,
                                })}
                            </span>
                        </li>
                    ))}
                </ul>
            </div>
            <div className='flex min-w-0 shrink-0 flex-wrap items-center gap-2'>
                <AuthDialog>
                    <Button size='sm'>
                        <LogIn aria-hidden='true' />
                        {t('guestSignIn')}
                    </Button>
                </AuthDialog>
                <Button asChild variant='outline' size='sm'>
                    <Link href='/table'>{t('openTable')}</Link>
                </Button>
            </div>
        </DashboardPanel>
    )
}

import { ChevronLeft } from 'lucide-react'
import { getLocale, getTranslations } from 'next-intl/server'
import { Button } from '@sharpening/core/components/button'
import { readHubSession } from '@entities/auth/session.server'
import { SettingsSection } from '@features/mail/settings-section/settings-section'
import { Link, redirect } from '@shared/mail/i18n/navigation'
import { AccountManager } from '@widgets/mail/account-settings/account-manager.client'
import { SyncPreferences } from '@widgets/mail/sync-preferences/sync-preferences.client'

const LOGIN_PATH = '/login'

const SettingsPage = async () => {
    const session = await readHubSession()
    if (session === null) return redirect({ href: LOGIN_PATH, locale: await getLocale() })

    const t = await getTranslations('settings')

    return (
        <div className='flex min-h-dvh flex-col bg-background pb-[env(safe-area-inset-bottom)] text-foreground'>
            <header data-sticky-chrome='header' className='sticky top-0 z-30 shrink-0 bg-sidebar pt-[env(safe-area-inset-top)]'>
                <div className='flex h-header-mobile items-stretch border-b border-border md:h-header'>
                    <Button variant='ghost' size='bar' asChild className='border-e border-border'>
                        <Link href='/mail' aria-label={t('backToMail')}>
                            <ChevronLeft aria-hidden='true' />
                            <span className='hidden sm:inline'>{t('backToMail')}</span>
                        </Link>
                    </Button>
                    <div className='flex min-w-0 flex-1 items-center gap-2 px-3'>
                        <h1 className='shrink-0 text-sm font-semibold'>{t('title')}</h1>
                        <p className='hidden min-w-0 truncate text-xs text-muted-foreground md:block'>{t('settingsDesc')}</p>
                    </div>
                </div>
            </header>
            <main className='grid flex-1 grid-cols-1 gap-px bg-border lg:grid-cols-2 2xl:grid-cols-3'>
                <AccountManager />
                <SettingsSection title={t('preferencesTitle')} className='lg:col-span-2 2xl:col-span-1'>
                    <SyncPreferences />
                </SettingsSection>
            </main>
        </div>
    )
}

export default SettingsPage

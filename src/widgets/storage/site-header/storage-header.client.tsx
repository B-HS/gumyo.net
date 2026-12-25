'use client'

import { HardDrive, User } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import type { FC } from 'react'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import { useViewer } from '@entities/auth/session.query'
import { AccountMenu } from '@features/account-menu/account-menu'
import { LoginCell } from '@features/site-header/login-cell'
import { SITES } from '@shared/constants/site'
import { useSitePathname } from '@shared/hooks/use-site-pathname'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { createLoginHref } from '@shared/lib/login-path'
import { mergeSearch } from '@shared/lib/search-params'
import { LOGIN_PATH, MY_PAGE_PATH, WORKSPACE_PATH } from '@shared/storage/constants/site'
import { BrandLink } from '@shared/ui/brand-link'
import { LocaleDropdown } from '@shared/ui/locale-dropdown'
import { SiteHeader } from '@shared/ui/site-header'
import { ThemeButton } from '@shared/ui/theme-button'
import { useStorageSignOut } from '@widgets/storage/site-header/use-storage-sign-out'

export const StorageHeader: FC = () => {
    const t = useTranslations()
    const locale = useLocale()
    const setLocale = useSetLocale()
    const pathname = useSitePathname()
    const searchParams = useSearchParams()
    const { status, user } = useViewer()
    const { isPending: isSigningOut, signOut } = useStorageSignOut()

    const currentPath = `${pathname}${mergeSearch(searchParams.toString(), {})}`
    const isLoginPage = pathname === LOGIN_PATH

    return (
        <SiteHeader
            brand={<BrandLink name={SITES.storage.name} />}
            end={
                <>
                    <ThemeButton
                        isWide
                        labels={{
                            system: t('ui.themeSystem'),
                            light: t('ui.themeLight'),
                            dark: t('ui.themeDark'),
                            action: t.raw('ui.themeAction'),
                        }}
                    />
                    <LocaleDropdown isWide value={locale} label={t.raw('languageLabel')} menuLabel={t('ui.language')} onChange={setLocale} />
                    {user ? (
                        <AccountMenu
                            variant='header'
                            user={{ name: user.name, email: user.email, avatarUrl: user.image ?? null }}
                            labels={{ trigger: t.raw('accountMenuLabel'), signOut: t('logout') }}
                            isSigningOut={isSigningOut}
                            onSignOut={signOut}>
                            <DropdownMenuItem asChild>
                                <Link href={MY_PAGE_PATH}>
                                    <User aria-hidden='true' className='text-muted-foreground' />
                                    {t('myPage')}
                                </Link>
                            </DropdownMenuItem>
                            <DropdownMenuItem asChild>
                                <Link href={WORKSPACE_PATH}>
                                    <HardDrive aria-hidden='true' className='text-muted-foreground' />
                                    {t('myStorage')}
                                </Link>
                            </DropdownMenuItem>
                        </AccountMenu>
                    ) : (
                        <LoginCell
                            label={t('login')}
                            href={isLoginPage ? currentPath : createLoginHref(currentPath)}
                            isPending={status === 'pending'}
                            isCurrent={isLoginPage}
                        />
                    )}
                </>
            }
        />
    )
}

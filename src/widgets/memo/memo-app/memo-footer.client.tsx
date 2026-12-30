'use client'

import { Settings } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { type FC, useState } from 'react'
import { DropdownMenuItem } from '@sharpening/core/components/dropdown-menu'
import type { SessionUser } from '@entities/auth/session.schema'
import { AccountMenu } from '@features/account-menu/account-menu'
import { SidebarFooter } from '@features/app-shell/sidebar-footer'
import { useAppSidebar } from '@features/app-shell/use-app-sidebar'
import { MemoLink } from '@features/memo/memo-link/memo-link'
import { useMemoState } from '@features/memo/memo-store/use-memo-store'
import { useSetLocale } from '@shared/i18n/use-set-locale'
import { SETTINGS_PATH } from '@shared/memo/constants/site'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { useMemoSignOut } from '@widgets/memo/memo-app/use-memo-sign-out'

type MemoFooterProps = { user: SessionUser }

export const MemoFooter: FC<MemoFooterProps> = ({ user }) => {
    const [isAsking, setIsAsking] = useState(false)

    const t = useTranslations()
    const locale = useLocale()
    const setLocale = useSetLocale()
    const { isCollapsed } = useAppSidebar()
    const { waitingCount } = useMemoState()
    const { isPending, signOut } = useMemoSignOut()

    const handleSignOut = () => (waitingCount > 0 ? setIsAsking(true) : signOut())

    return (
        <>
            <SidebarFooter
                themeLabels={{
                    system: t('ui.themeSystem'),
                    light: t('ui.themeLight'),
                    dark: t('ui.themeDark'),
                    action: t.raw('ui.themeAction'),
                }}
                locale={{ value: locale, label: t.raw('memo.languageLabel'), menuLabel: t('ui.language'), onChange: setLocale }}
                account={
                    <AccountMenu
                        variant='sidebar'
                        user={{ name: user.name, email: user.email, avatarUrl: user.image ?? null }}
                        labels={{ trigger: t.raw('memo.accountMenu'), signOut: t('memo.logout') }}
                        isCollapsed={isCollapsed}
                        isSigningOut={isPending}
                        onSignOut={handleSignOut}>
                        <DropdownMenuItem asChild>
                            <MemoLink href={SETTINGS_PATH}>
                                <Settings aria-hidden='true' className='text-muted-foreground' />
                                {t('memo.settings')}
                            </MemoLink>
                        </DropdownMenuItem>
                    </AccountMenu>
                }
            />
            <ConfirmDialog
                open={isAsking}
                title={t('memo.signOutLosesTitle')}
                description={t('memo.signOutLosesDescription', { count: waitingCount })}
                cancelLabel={t('memo.cancel')}
                confirmLabel={t('memo.logout')}
                onConfirm={signOut}
                onOpenChange={setIsAsking}
            />
        </>
    )
}

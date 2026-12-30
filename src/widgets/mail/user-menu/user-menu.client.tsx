'use client'

import { RotateCw, Settings, Sun, Users } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import type { FC } from 'react'
import { toast } from 'sonner'
import { DropdownMenuItem, DropdownMenuSeparator } from '@sharpening/core/components/dropdown-menu'
import { Spinner } from '@sharpening/core/components/spinner'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { AccountMenu } from '@features/account-menu/account-menu'
import { AccountRadioItems } from '@features/mail/account-switcher/account-radio-items'
import { Link } from '@shared/mail/i18n/navigation'
import { endSession } from '@shared/mail/lib/end-session'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@shared/ui/dropdown-menu-sub'
import { RadioMenuGroup } from '@shared/ui/radio-menu-group'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'
import { THEME_MODES } from '@shared/ui/theme-mode.constant'

export type UserMenuProps = {
    user: { name: string; email: string; image: string | null }
    accounts: MailboxAccount[]
    selectedAccountId: number | undefined
    onSelectAccount: (accountId: number) => void
    onAddAccount: () => void
    onSyncAll: () => void
    isSyncing: boolean
    lastSyncLabel?: string | null
}

/** Account menu at the end of the header. On narrow screens it also holds the cells that the header hides. */
export const UserMenu: FC<UserMenuProps> = ({
    user,
    accounts,
    selectedAccountId,
    onSelectAccount,
    onAddAccount,
    onSyncAll,
    isSyncing,
    lastSyncLabel = null,
}) => {
    const t = useTranslations()
    const locale = useLocale()
    const { theme, setTheme } = useTheme()
    const { isPending: isSigningOut, signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: [],
        onSignedOut: () => endSession(locale),
        onError: () => toast.error(t('auth.logoutFailed')),
    })

    const hasAccounts = accounts.length > 0
    const currentTheme = THEME_MODES.find((mode) => mode === theme) ?? 'system'
    const themeOptions = THEME_MODES.map((mode) => ({ value: mode, label: t(`mail.theme.${mode}`) }))

    return (
        <AccountMenu
            variant='header'
            user={{ name: user.name || user.email, email: user.email, avatarUrl: user.image }}
            labels={{ trigger: t.raw('mail.userMenu'), signOut: t('auth.logout') }}
            isSigningOut={isSigningOut}
            onSignOut={signOut}>
            {lastSyncLabel && (
                <>
                    <p className='truncate px-2 py-1 text-2xs leading-normal text-muted-foreground tabular-nums xl:hidden'>{lastSyncLabel}</p>
                    <DropdownMenuSeparator className='xl:hidden' />
                </>
            )}
            {hasAccounts && (
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger className='lg:hidden'>
                        <Users aria-hidden='true' className='text-muted-foreground' />
                        {t('mail.switchAccount')}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className='flex max-h-72 w-64 flex-col p-0'>
                        <ScrollFrame contentClassName='p-1'>
                            <AccountRadioItems
                                accounts={accounts}
                                selectedAccountId={selectedAccountId}
                                onSelectAccount={onSelectAccount}
                                onAddAccount={onAddAccount}
                            />
                        </ScrollFrame>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
            )}
            <DropdownMenuItem className='md:hidden' onSelect={onSyncAll} disabled={isSyncing || !hasAccounts}>
                {isSyncing ? (
                    <Spinner className='size-3.5' label={t('common.loading')} />
                ) : (
                    <RotateCw aria-hidden='true' className='text-muted-foreground' />
                )}
                {t('mail.syncAll')}
            </DropdownMenuItem>
            <DropdownMenuSub>
                <DropdownMenuSubTrigger className='md:hidden'>
                    <Sun aria-hidden='true' className='text-muted-foreground' />
                    {t('mail.theme.title')}
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent>
                    <RadioMenuGroup value={currentTheme} options={themeOptions} onChange={setTheme} />
                </DropdownMenuSubContent>
            </DropdownMenuSub>
            <DropdownMenuSeparator className={hasAccounts ? 'lg:hidden' : 'md:hidden'} />
            <DropdownMenuItem asChild>
                <Link href='/mail/settings'>
                    <Settings aria-hidden='true' className='text-muted-foreground' />
                    {t('settings.title')}
                </Link>
            </DropdownMenuItem>
        </AccountMenu>
    )
}

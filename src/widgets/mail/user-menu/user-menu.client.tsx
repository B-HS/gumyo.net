'use client'

import { LogOut, Plus, RotateCw, Settings, Sun, Users } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import { useTheme } from 'next-themes'
import type { FC } from 'react'
import { toast } from 'sonner'
import { Avatar, AvatarFallback, AvatarImage } from '@sharpening/core/components/avatar'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { Spinner } from '@sharpening/core/components/spinner'
import { authClient } from '@entities/auth/auth-client'
import { useSignOut } from '@entities/auth/use-sign-out'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { Link } from '@shared/mail/i18n/navigation'
import { endSession } from '@shared/mail/lib/end-session'
import { DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from '@shared/ui/dropdown-menu-sub'
import { ScrollFrame } from '@shared/ui/scroll-frame.client'

const THEME_OPTIONS = ['light', 'dark', 'system'] as const

export type UserMenuProps = {
    user: { name: string; email: string; image: string | null }
    accounts: MailboxAccount[]
    selectedAccountId: number | undefined
    onSelectAccount: (accountId: number) => void
    onAddAccount: () => void
    onSyncAll: () => void
    isSyncing: boolean
    lastSyncLabel?: string | null
    className?: string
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
    className,
}) => {
    const t = useTranslations()
    const locale = useLocale()
    const { theme, setTheme } = useTheme()
    const { signOut } = useSignOut({
        client: authClient,
        viewerQueryKeys: [],
        onSignedOut: () => endSession(locale),
        onError: () => toast.error(t('auth.logoutFailed')),
    })

    const initial = (Array.from(user.name || user.email)[0] ?? '').toUpperCase()
    const hasAccounts = accounts.length > 0

    const handleAccountChange = (value: string) => {
        const account = accounts.find((item) => String(item.id) === value)
        if (account) onSelectAccount(account.id)
    }

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button type='button' variant='ghost' size='bar-icon' aria-label={t('mail.userMenu')} className={className}>
                    <Avatar className='size-6'>
                        {user.image && <AvatarImage src={user.image} alt='' />}
                        <AvatarFallback>{initial}</AvatarFallback>
                    </Avatar>
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align='end' className='w-56'>
                <div className='flex flex-col gap-0.5 px-2 py-1.5'>
                    <p className='truncate text-xs leading-normal font-medium text-foreground'>{user.name || user.email}</p>
                    <p className='truncate text-2xs leading-normal text-muted-foreground'>{user.email}</p>
                    {lastSyncLabel && (
                        <p className='truncate text-2xs leading-normal text-muted-foreground tabular-nums xl:hidden'>{lastSyncLabel}</p>
                    )}
                </div>
                <DropdownMenuSeparator />
                {hasAccounts && (
                    <DropdownMenuSub>
                        <DropdownMenuSubTrigger className='lg:hidden'>
                            <Users aria-hidden='true' />
                            {t('mail.switchAccount')}
                        </DropdownMenuSubTrigger>
                        <DropdownMenuSubContent className='flex max-h-72 w-64 flex-col p-0'>
                            <ScrollFrame contentClassName='p-1'>
                                <DropdownMenuRadioGroup value={selectedAccountId?.toString()} onValueChange={handleAccountChange}>
                                    {accounts.map((account) => (
                                        <DropdownMenuRadioItem key={account.id} value={account.id.toString()} title={account.email}>
                                            <span className='min-w-0 truncate leading-normal'>{account.displayName ?? account.email}</span>
                                        </DropdownMenuRadioItem>
                                    ))}
                                </DropdownMenuRadioGroup>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem onSelect={onAddAccount}>
                                    <Plus aria-hidden='true' />
                                    {t('mail.addAccount')}
                                </DropdownMenuItem>
                            </ScrollFrame>
                        </DropdownMenuSubContent>
                    </DropdownMenuSub>
                )}
                <DropdownMenuItem className='md:hidden' onSelect={onSyncAll} disabled={isSyncing || !hasAccounts}>
                    {isSyncing ? <Spinner className='size-3.5' label={t('common.loading')} /> : <RotateCw aria-hidden='true' />}
                    {t('mail.syncAll')}
                </DropdownMenuItem>
                <DropdownMenuSub>
                    <DropdownMenuSubTrigger className='md:hidden'>
                        <Sun aria-hidden='true' />
                        {t('mail.theme.title')}
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent>
                        <DropdownMenuRadioGroup value={theme} onValueChange={setTheme}>
                            {THEME_OPTIONS.map((option) => (
                                <DropdownMenuRadioItem key={option} value={option}>
                                    {t(`mail.theme.${option}`)}
                                </DropdownMenuRadioItem>
                            ))}
                        </DropdownMenuRadioGroup>
                    </DropdownMenuSubContent>
                </DropdownMenuSub>
                <DropdownMenuSeparator className={hasAccounts ? 'lg:hidden' : 'md:hidden'} />
                <DropdownMenuItem asChild>
                    <Link href='/mail/settings'>
                        <Settings aria-hidden='true' />
                        {t('settings.title')}
                    </Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onSelect={signOut}>
                    <LogOut aria-hidden='true' />
                    {t('auth.logout')}
                </DropdownMenuItem>
            </DropdownMenuContent>
        </DropdownMenu>
    )
}

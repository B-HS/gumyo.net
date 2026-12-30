'use client'

import { ChevronDown } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import { AccountRadioItems } from '@features/mail/account-switcher/account-radio-items'
import { UserAvatar } from '@shared/ui/user-avatar'

const UNKNOWN_ACCOUNT_NAME = '?'

export type AccountSwitcherProps = {
    accounts: MailboxAccount[]
    selectedAccountId: number | undefined
    onSelectAccount: (accountId: number) => void
    onAddAccount: () => void
    isCollapsed?: boolean
    className?: string
}

/** Menu that switches the mail account. It keeps its column in the header when there is no account yet. */
export const AccountSwitcher: FC<AccountSwitcherProps> = ({
    accounts,
    selectedAccountId,
    onSelectAccount,
    onAddAccount,
    isCollapsed = false,
    className,
}) => {
    const t = useTranslations('mail')

    if (accounts.length === 0) return <div aria-hidden='true' className={className} />

    const selectedAccount = accounts.find((account) => account.id === selectedAccountId)
    const selectedLabel = selectedAccount?.displayName ?? selectedAccount?.email ?? ''

    return (
        <div className={cn('flex min-w-0', className)}>
            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button
                        variant='ghost'
                        size='bar'
                        aria-label={isCollapsed ? t('switchAccount') : t('switchAccountLabel', { name: selectedLabel })}
                        title={isCollapsed ? selectedLabel : undefined}
                        className={cn('w-full min-w-0 gap-2', isCollapsed ? 'justify-center px-0' : 'justify-start ps-3 pe-2')}>
                        <UserAvatar name={selectedLabel || UNKNOWN_ACCOUNT_NAME} avatarUrl={null} size={24} />
                        {!isCollapsed && (
                            <>
                                <span className='min-w-0 flex-1 truncate text-start leading-normal'>{selectedLabel}</span>
                                <ChevronDown aria-hidden='true' className='text-muted-foreground' />
                            </>
                        )}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align='start' className='w-64'>
                    <DropdownMenuLabel>{t('switchAccount')}</DropdownMenuLabel>
                    <AccountRadioItems
                        accounts={accounts}
                        selectedAccountId={selectedAccountId}
                        onSelectAccount={onSelectAccount}
                        onAddAccount={onAddAccount}
                    />
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
}

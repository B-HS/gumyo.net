'use client'

import { ChevronDown, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Avatar, AvatarFallback } from '@sharpening/core/components/avatar'
import { Button } from '@sharpening/core/components/button'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from '@sharpening/core/components/dropdown-menu'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'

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
    const initial = (Array.from(selectedLabel)[0] ?? '?').toUpperCase()

    const handleValueChange = (value: string) => {
        const account = accounts.find((item) => String(item.id) === value)
        if (account) onSelectAccount(account.id)
    }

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
                        <Avatar className='size-6'>
                            <AvatarFallback>{initial}</AvatarFallback>
                        </Avatar>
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
                    <DropdownMenuRadioGroup value={selectedAccountId?.toString()} onValueChange={handleValueChange}>
                        {accounts.map((account) => (
                            <DropdownMenuRadioItem key={account.id} value={account.id.toString()} title={account.email}>
                                <span className='min-w-0 truncate leading-normal'>{account.displayName ?? account.email}</span>
                            </DropdownMenuRadioItem>
                        ))}
                    </DropdownMenuRadioGroup>
                    <DropdownMenuSeparator />
                    <DropdownMenuItem onSelect={onAddAccount}>
                        <Plus aria-hidden='true' />
                        {t('addAccount')}
                    </DropdownMenuItem>
                </DropdownMenuContent>
            </DropdownMenu>
        </div>
    )
}

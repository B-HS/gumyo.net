'use client'

import { Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { DropdownMenuItem, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator } from '@sharpening/core/components/dropdown-menu'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'

type AccountRadioItemsProps = {
    accounts: MailboxAccount[]
    selectedAccountId: number | undefined
    onSelectAccount: (accountId: number) => void
    onAddAccount: () => void
}

/** Mail accounts to pick from and the item that adds one. Place it inside the content of a dropdown menu. */
export const AccountRadioItems: FC<AccountRadioItemsProps> = ({ accounts, selectedAccountId, onSelectAccount, onAddAccount }) => {
    const t = useTranslations('mail')

    const handleValueChange = (value: string) => {
        const account = accounts.find((item) => String(item.id) === value)
        if (account) onSelectAccount(account.id)
    }

    return (
        <>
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
        </>
    )
}

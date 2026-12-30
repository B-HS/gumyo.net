'use client'

import { useTranslations } from 'next-intl'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { AccountRow } from '@features/mail/account-tree/account-row'
import { SortableHandle } from '@features/sortable-rows/sortable-handle'
import { useSortableRow } from '@features/sortable-rows/use-sortable-row'

export type AccountReorderRowProps = Omit<ComponentProps<typeof AccountRow>, 'isOpen' | 'isReordering' | 'handleSlot' | 'onToggle' | 'folderListId'>

export const AccountReorderRow: FC<AccountReorderRowProps> = ({ account, ...props }) => {
    const t = useTranslations('mail.reorder')
    const { rowProps, handleProps, isDragging } = useSortableRow(String(account.id), t('role'))

    return (
        <section
            {...rowProps}
            aria-label={account.email}
            className={cn('border-b border-sidebar-border bg-sidebar last:border-b-0', isDragging && 'relative z-10 bg-sidebar-accent')}>
            <AccountRow
                {...props}
                account={account}
                isOpen={false}
                isReordering
                handleSlot={
                    <SortableHandle
                        size='bar-icon'
                        label={t('handle', { name: account.displayName ?? account.email })}
                        className='w-8 border-e border-sidebar-border hover:bg-sidebar-accent/70 pointer-coarse:w-11'
                        {...handleProps}
                    />
                }
            />
        </section>
    )
}

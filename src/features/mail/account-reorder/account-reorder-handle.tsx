'use client'

import { GripVertical } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { MailboxAccount } from '@entities/mailbox/mailbox.schema'
import type { SortableListHandleProps } from '@shared/mail/ui/sortable-list'

type AccountReorderHandleProps = {
    account: Pick<MailboxAccount, 'displayName' | 'email'>
    handleProps: SortableListHandleProps
    className?: string
}

export const AccountReorderHandle: FC<AccountReorderHandleProps> = ({ account, handleProps, className }) => {
    const t = useTranslations('mail.reorder')
    const { listeners, ...buttonProps } = handleProps

    return (
        <Button
            type='button'
            variant='ghost'
            size='bar-icon'
            aria-label={t('handle', { name: account.displayName ?? account.email })}
            className={cn('cursor-grab touch-none text-muted-foreground hover:text-foreground active:cursor-grabbing', className)}
            {...buttonProps}
            {...listeners}>
            <GripVertical aria-hidden='true' />
        </Button>
    )
}

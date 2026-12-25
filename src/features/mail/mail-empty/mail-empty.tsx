'use client'

import { Inbox, Mail, MailPlus, Plus, RotateCw } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { Link } from '@shared/mail/i18n/navigation'
import { BusyButton } from '@shared/ui/busy-button'
import { EmptyState } from '@shared/ui/empty-state'

const ADD_ACCOUNT_HREF = '/mail/settings'
const EMPTY_CLASS = 'min-h-44'

export type MailEmptyProps = {
    type: 'no-selection' | 'empty-folder' | 'no-account'
    onSync?: () => void
    isSyncing?: boolean
    onCompose?: () => void
    className?: string
}

/** Fills a mail pane that has nothing to show. A button appears only when its handler is given. */
export const MailEmpty: FC<MailEmptyProps> = ({ type, onSync, isSyncing = false, onCompose, className }) => {
    const t = useTranslations()

    if (type === 'no-account') {
        return (
            <EmptyState
                icon={<Mail />}
                title={t('mail.noAccountsSidebar')}
                description={t('mail.noAccountsSidebarDesc')}
                action={
                    <Button variant='outline' size='sm' asChild>
                        <Link href={ADD_ACCOUNT_HREF}>
                            <Plus aria-hidden='true' />
                            {t('mail.addAccount')}
                        </Link>
                    </Button>
                }
                className={cn(EMPTY_CLASS, className)}
            />
        )
    }

    if (type === 'no-selection') {
        return (
            <EmptyState
                icon={<Mail />}
                title={t('mail.noSelection')}
                description={t('mail.noSelectionDesc')}
                action={
                    onCompose && (
                        <Button type='button' variant='outline' size='sm' onClick={onCompose}>
                            <MailPlus aria-hidden='true' />
                            {t('mail.composeHint')}
                        </Button>
                    )
                }
                className={cn(EMPTY_CLASS, className)}
            />
        )
    }

    return (
        <EmptyState
            icon={<Inbox />}
            title={t('mail.emptyFolder')}
            description={t('mail.emptyFolderDesc')}
            action={
                onSync && (
                    <BusyButton
                        type='button'
                        variant='outline'
                        size='sm'
                        isBusy={isSyncing}
                        busyLabel={t('common.loading')}
                        icon={<RotateCw aria-hidden='true' />}
                        onClick={onSync}>
                        {t('mail.syncNow')}
                    </BusyButton>
                )
            }
            className={cn(EMPTY_CLASS, className)}
        />
    )
}

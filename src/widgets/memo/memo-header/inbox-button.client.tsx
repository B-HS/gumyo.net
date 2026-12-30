'use client'

import { Bell } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from '@sharpening/core/components/drawer'
import { Popover, PopoverContent, PopoverTrigger } from '@sharpening/core/components/popover'
import { useUnreadCount } from '@features/memo/notification/use-unread-count'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'
import { InboxBox } from '@widgets/memo/inbox-box/inbox-box.client'
import type { MemoDialog } from '@widgets/memo/memo-dialogs/memo-dialog.type'

type InboxButtonProps = {
    isOpen: boolean
    /** Opens a drawer from the bottom of a phone instead of a box below the button. */
    isDrawer: boolean
    /** The memo that is open. */
    selectedId: string | null
    onOpenChange: (isOpen: boolean) => void
    onDialogOpen: (dialog: MemoDialog) => void
}

/** The bell and what the user was told of. A mark on the bell says that something was not seen yet. */
export const InboxButton: FC<InboxButtonProps> = ({ isOpen, isDrawer, selectedId, onOpenChange, onDialogOpen }) => {
    const t = useTranslations('memo')
    const unreadCount = useUnreadCount()

    const name = unreadCount === 0 ? t('header.inbox') : t('header.inboxUnread', { count: unreadCount })
    const icon = (
        <span className='relative flex'>
            <Bell aria-hidden='true' />
            {unreadCount === 0 ? null : (
                <span aria-hidden='true' data-slot='unread-mark' className='absolute -inset-e-0.5 -top-0.5 size-1.5 bg-signal' />
            )}
        </span>
    )
    const box = <InboxBox selectedId={selectedId} onDialogOpen={onDialogOpen} onClose={() => onOpenChange(false)} />

    if (isDrawer)
        return (
            <Drawer open={isOpen} onOpenChange={onOpenChange}>
                <DrawerTrigger asChild>
                    <BarIconButton isWide label={name}>
                        {icon}
                    </BarIconButton>
                </DrawerTrigger>
                <DrawerContent aria-describedby={undefined} labels={{ close: t('close') }} className='h-[85dvh]'>
                    <DrawerHeader>
                        <DrawerTitle>{t('inbox')}</DrawerTitle>
                    </DrawerHeader>
                    {box}
                </DrawerContent>
            </Drawer>
        )

    return (
        <Popover open={isOpen} onOpenChange={onOpenChange}>
            <PopoverTrigger asChild>
                <BarButton label={t('header.inbox')} aria-label={name} icon={icon} hasSelection={isOpen} />
            </PopoverTrigger>
            <PopoverContent
                align='end'
                sideOffset={0}
                collisionPadding={0}
                aria-label={t('inbox')}
                className='flex h-[min(36rem,var(--radix-popover-content-available-height))] w-96 flex-col'>
                <h2 className='flex h-sub-bar shrink-0 items-center border-b border-border px-3.5 text-xs leading-normal font-semibold'>
                    {t('inbox')}
                </h2>
                {box}
            </PopoverContent>
        </Popover>
    )
}

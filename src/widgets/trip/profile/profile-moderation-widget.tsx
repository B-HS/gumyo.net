'use client'

import { Ban, Ellipsis, Flag, LockOpen, UserX } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, useRef, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { useUnblockUser } from '@entities/trip/community/community.query'
import { useBanUser, useUnbanUser } from '@entities/trip/report/report.query'
import { BlockUserDialog } from '@features/trip/report/block-user-dialog'
import { ReportDialog } from '@features/trip/report/report-dialog'
import { useRouter } from '@shared/i18n/navigation'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BusyButton } from '@shared/ui/busy-button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type ProfileModerationWidgetProps = {
    userId: string
    name: string
    isBlocked: boolean
    canSuspend: boolean
    isSuspended: boolean
}

type Dialog = 'report' | 'block' | 'suspend'

/**
 * Actions on the profile of someone else. Render it only for a signed-in viewer, and set `canSuspend` and `isSuspended` only for an administrator.
 */
export const ProfileModerationWidget: FC<ProfileModerationWidgetProps> = ({ userId, name, isBlocked, canSuspend, isSuspended }) => {
    const menuTriggerRef = useRef<HTMLButtonElement>(null)
    const [openDialog, setOpenDialog] = useState<Dialog | null>(null)
    const t = useTranslations('community')
    const tCard = useTranslations('trips.card')
    const router = useRouter()
    const unblockUser = useUnblockUser()
    const banUser = useBanUser(() => router.refresh())
    const unbanUser = useUnbanUser(() => router.refresh())
    const unblockRef = useFocusHandoff(() => () => menuTriggerRef.current)

    const getDialogProps = (dialog: Dialog) => ({
        open: openDialog === dialog,
        onOpenChange: (isOpen: boolean) => setOpenDialog(isOpen ? dialog : null),
    })

    const handleSuspend = async () => {
        try {
            await banUser.mutateAsync(userId)
            return true
        } catch {
            return false
        }
    }

    const items: ActionMenuItem[] = [
        { key: 'report', label: t('moderation.report'), icon: <Flag />, onSelect: () => setOpenDialog('report') },
        ...(canSuspend && isSuspended
            ? [
                  {
                      key: 'unban',
                      label: t('moderation.unban'),
                      icon: <LockOpen />,
                      isDisabled: unbanUser.isPending,
                      onSelect: () => unbanUser.mutate(userId),
                  },
              ]
            : []),
        ...(isBlocked
            ? []
            : [{ key: 'block', label: t('moderation.block'), icon: <UserX />, isDestructive: true, onSelect: () => setOpenDialog('block') }]),
        ...(canSuspend && !isSuspended
            ? [{ key: 'suspend', label: t('admin.suspend'), icon: <Ban />, isDestructive: true, onSelect: () => setOpenDialog('suspend') }]
            : []),
    ]

    return (
        <>
            {isBlocked ? (
                <BusyButton
                    ref={unblockRef}
                    type='button'
                    variant='outline'
                    isBusy={unblockUser.isPending}
                    onClick={() => unblockUser.mutate(userId, { onSuccess: () => router.refresh() })}>
                    {t('moderation.unblock')}
                </BusyButton>
            ) : null}
            <ActionMenu
                items={items}
                trigger={
                    <Button ref={menuTriggerRef} type='button' variant='outline' size='icon-sm' aria-label={tCard('menuAria', { title: name })}>
                        <Ellipsis aria-hidden='true' />
                    </Button>
                }
            />
            <ReportDialog {...getDialogProps('report')} target={{ kind: 'user', targetId: userId }} />
            <BlockUserDialog {...getDialogProps('block')} userId={userId} onBlocked={() => router.refresh()} />
            <ConfirmDialog
                {...getDialogProps('suspend')}
                title={t('admin.suspendTitle')}
                description={t('admin.suspendDescription', { name })}
                cancelLabel={t('moderation.cancel')}
                confirmLabel={t('admin.suspend')}
                onConfirm={handleSuspend}
            />
        </>
    )
}

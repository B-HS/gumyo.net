'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { useBlockUser } from '@entities/trip/community/community.query'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

export type BlockUserDialogProps = {
    userId: string
    open: boolean
    /** Pass `none` where the screen shows a post of that user and leaves it, because the post then answers 404. */
    refetchType?: 'active' | 'none'
    onOpenChange: (open: boolean) => void
    onBlocked?: () => void
    onCloseAutoFocus?: (event: Event) => void
}

/**
 * Asks before the signed-in user blocks someone. It stays open when the request fails. Refresh or leave the screen in `onBlocked`.
 */
export const BlockUserDialog: FC<BlockUserDialogProps> = ({ userId, refetchType, onBlocked, ...dialogProps }) => {
    const t = useTranslations('community.post')
    const tUi = useTranslations('ui')
    const { mutateAsync: blockUser } = useBlockUser({ refetchType })

    const handleConfirm = async () => {
        try {
            await blockUser(userId)
        } catch {
            return false
        }

        onBlocked?.()
        return true
    }

    return (
        <ConfirmDialog
            {...dialogProps}
            title={t('blockTitle')}
            description={t('blockDescription')}
            cancelLabel={tUi('cancel')}
            confirmLabel={t('block')}
            pendingLabel={t('blocking')}
            onConfirm={handleConfirm}
        />
    )
}

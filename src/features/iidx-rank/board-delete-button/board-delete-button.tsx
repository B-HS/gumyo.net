'use client'

import { Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

export type BoardDeleteButtonProps = {
    label: string
    confirmTitle: string
    /** Resolves to whether it was deleted. The dialog stays open after a failure. */
    onDelete: () => Promise<boolean>
}

export const BoardDeleteButton: FC<BoardDeleteButtonProps> = ({ label, confirmTitle, onDelete }) => {
    const t = useTranslations()

    return (
        <ConfirmDialog
            title={confirmTitle}
            description={t('board.deleteConfirmDescription')}
            cancelLabel={t('ui.cancel')}
            confirmLabel={label}
            pendingLabel={t('ui.loading')}
            onConfirm={onDelete}
            trigger={
                <Button type='button' variant='ghost' size='icon-xs' aria-label={label}>
                    <Trash2 aria-hidden='true' />
                </Button>
            }
        />
    )
}

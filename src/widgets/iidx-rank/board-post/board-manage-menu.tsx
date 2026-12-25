'use client'

import { Ban, Trash2 } from 'lucide-react'
import { useTranslations } from 'next-intl'
import { type FC, type ReactElement, useState } from 'react'
import { ActionMenu } from '@shared/ui/action-menu'
import { ConfirmDialog } from '@shared/ui/confirm-dialog'

export type BoardManageMenuProps = {
    trigger: ReactElement
    authorName: string
    deleteLabel: string
    deleteTitle: string
    onBlock?: () => Promise<boolean>
    onDelete?: () => Promise<boolean>
}

/**
 * Block and delete behind one button, each with its own confirmation. An action that the viewer cannot do is left out, and without any action nothing is drawn.
 */
export const BoardManageMenu: FC<BoardManageMenuProps> = ({ trigger, authorName, deleteLabel, deleteTitle, onBlock, onDelete }) => {
    const [isBlockOpen, setIsBlockOpen] = useState(false)
    const [isDeleteOpen, setIsDeleteOpen] = useState(false)

    const t = useTranslations()
    const dialogLabels = { cancelLabel: t('ui.cancel'), pendingLabel: t('ui.loading') }

    return (
        <>
            <ActionMenu
                trigger={trigger}
                contentClassName='min-w-40'
                items={[
                    ...(onBlock ? [{ key: 'block', label: t('board.block'), icon: <Ban />, onSelect: () => setIsBlockOpen(true) }] : []),
                    ...(onDelete
                        ? [{ key: 'delete', label: deleteLabel, icon: <Trash2 />, isDestructive: true, onSelect: () => setIsDeleteOpen(true) }]
                        : []),
                ]}
            />
            {onBlock ? (
                <ConfirmDialog
                    {...dialogLabels}
                    open={isBlockOpen}
                    onOpenChange={setIsBlockOpen}
                    title={t('board.blockConfirmTitle')}
                    description={t('board.blockConfirmDescription', { name: authorName })}
                    confirmLabel={t('board.block')}
                    onConfirm={onBlock}
                />
            ) : null}
            {onDelete ? (
                <ConfirmDialog
                    {...dialogLabels}
                    open={isDeleteOpen}
                    onOpenChange={setIsDeleteOpen}
                    title={deleteTitle}
                    description={t('board.deleteConfirmDescription')}
                    confirmLabel={deleteLabel}
                    onConfirm={onDelete}
                />
            ) : null}
        </>
    )
}

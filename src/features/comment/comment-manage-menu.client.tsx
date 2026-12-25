'use client'

import { Ellipsis, Lock, LockOpen, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BusyButton } from '@shared/ui/busy-button'

type CommentManageMenuLabels = { trigger: string; heading?: string; makeSecret: string; makePublic?: string; delete: string }

export type CommentManageMenuProps = {
    isSecret: boolean
    isBusy: boolean
    onMakeSecret: () => void
    onRequestDelete: () => void
} & (
    | { labels: CommentManageMenuLabels & { makePublic: string }; onMakePublic: () => void }
    | { labels: CommentManageMenuLabels; onMakePublic?: undefined }
)

const MENU_OPEN_KEYS = ['Enter', ' ', 'ArrowDown']

export const CommentManageMenu: FC<CommentManageMenuProps> = ({ labels, isSecret, isBusy, onMakeSecret, onMakePublic, onRequestDelete }) => {
    const getVisibilityItems = (): ActionMenuItem[] => {
        if (!isSecret) return [{ key: 'make-secret', label: labels.makeSecret, icon: <Lock />, onSelect: onMakeSecret }]
        if (!onMakePublic) return []
        return [{ key: 'make-public', label: labels.makePublic, icon: <LockOpen />, onSelect: onMakePublic }]
    }

    return (
        <ActionMenu
            label={labels.heading}
            contentClassName='min-w-40'
            items={[
                ...getVisibilityItems(),
                { key: 'delete-comment', label: labels.delete, icon: <Trash2 />, isDestructive: true, onSelect: onRequestDelete },
            ]}
            trigger={
                <BusyButton
                    type='button'
                    variant='ghost'
                    size='icon-xs'
                    aria-label={labels.trigger}
                    isBusy={isBusy}
                    icon={<Ellipsis aria-hidden='true' />}
                    onPointerDown={isBusy ? (event) => event.preventDefault() : undefined}
                    onKeyDown={isBusy ? (event) => MENU_OPEN_KEYS.includes(event.key) && event.preventDefault() : undefined}
                />
            }
        />
    )
}

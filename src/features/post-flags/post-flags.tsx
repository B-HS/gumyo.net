'use client'

import { Ellipsis, Eye, EyeOff, MessageSquare, MessageSquareOff, Pin, PinOff, Trash2 } from 'lucide-react'
import type { FC, ReactNode } from 'react'
import { Spinner } from '@sharpening/core/components/spinner'
import { ActionMenu, type ActionMenuItem } from '@shared/ui/action-menu'
import { BarIconButton } from '@shared/ui/bar-icon-button'

export type PostFlag = 'isNotice' | 'isComment' | 'isHide'

export type PostFlagsProps = {
    labels: { trigger: string; heading: string; saving: string; delete: string; flags: Record<PostFlag, { on: string; off: string }> }
    flags: Record<PostFlag, boolean>
    pendingFlag: PostFlag | null
    extraItems?: readonly ActionMenuItem[]
    onToggle: (flag: PostFlag) => void
    onRequestDelete: () => void
}

const FLAG_ICONS = [
    { flag: 'isNotice', onIcon: <PinOff />, offIcon: <Pin /> },
    { flag: 'isComment', onIcon: <MessageSquareOff />, offIcon: <MessageSquare /> },
    { flag: 'isHide', onIcon: <Eye />, offIcon: <EyeOff /> },
] as const satisfies readonly { flag: PostFlag; onIcon: ReactNode; offIcon: ReactNode }[]

/**
 * Manage menu of a post for the second last cell of a page bar. `labels.flags` names the action offered while the flag is on or off, not the state.
 */
export const PostFlags: FC<PostFlagsProps> = ({ labels, flags, pendingFlag, extraItems = [], onToggle, onRequestDelete }) => {
    const isSaving = pendingFlag !== null

    return (
        <ActionMenu
            label={labels.heading}
            items={[
                ...FLAG_ICONS.map(({ flag, onIcon, offIcon }) => ({
                    key: flag,
                    label: flags[flag] ? labels.flags[flag].on : labels.flags[flag].off,
                    icon: flags[flag] ? onIcon : offIcon,
                    isDisabled: isSaving,
                    onSelect: () => onToggle(flag),
                })),
                ...extraItems,
                { key: 'delete-post', label: labels.delete, icon: <Trash2 />, isDestructive: true, onSelect: onRequestDelete },
            ]}
            trigger={
                <BarIconButton label={labels.trigger} isWide aria-busy={isSaving || undefined}>
                    {isSaving ? <Spinner label={labels.saving} className='size-3.5 text-current' /> : <Ellipsis aria-hidden='true' />}
                </BarIconButton>
            }
        />
    )
}

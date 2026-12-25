'use client'

import { ArrowLeft, ArrowRight, Copy, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { BarButton } from '@shared/ui/bar-button'
import { BarIconButton } from '@shared/ui/bar-icon-button'

type BadgeEditorActionsProps = {
    canMoveBackward: boolean
    canMoveForward: boolean
    onMove: (step: -1 | 1) => void
    onDuplicate: () => void
    onDelete: () => void
}

export const BadgeEditorActions: FC<BadgeEditorActionsProps> = ({ canMoveBackward, canMoveForward, onMove, onDuplicate, onDelete }) => (
    <div className='flex h-9 items-stretch border-b border-border'>
        <BarIconButton label='Move left' hint={canMoveBackward ? undefined : 'This is the first badge'} line='end' isWide onClick={() => onMove(-1)}>
            <ArrowLeft />
        </BarIconButton>
        <BarIconButton label='Move right' hint={canMoveForward ? undefined : 'This is the last badge'} line='end' isWide onClick={() => onMove(1)}>
            <ArrowRight />
        </BarIconButton>
        <BarButton label='Duplicate' icon={<Copy />} line='end' className='flex-1' onClick={onDuplicate} />
        <BarButton label='Delete' icon={<Trash2 />} line='none' className='flex-1' onClick={onDelete} />
    </div>
)

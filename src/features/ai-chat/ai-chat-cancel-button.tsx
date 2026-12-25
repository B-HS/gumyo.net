'use client'

import { Square } from 'lucide-react'
import type { FC, RefObject } from 'react'
import { BarButton } from '@shared/ui/bar-button'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type AiChatCancelButtonProps = { label: string; nextFocusRef: RefObject<HTMLElement | null>; onCancel: () => void }

/**
 * Stop cell, which leaves the document as soon as the answer ends. Keyboard focus on it moves to `nextFocusRef` instead of being lost.
 */
export const AiChatCancelButton: FC<AiChatCancelButtonProps> = ({ label, nextFocusRef, onCancel }) => {
    const handoffRef = useFocusHandoff(() => () => nextFocusRef.current)

    return <BarButton ref={handoffRef} label={label} icon={<Square className='fill-current' />} onClick={onCancel} />
}

'use client'

import { Plus, Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { useFocusHandoff } from '@shared/ui/use-focus-handoff'

export type EditIconButtonProps = { action: 'add' | 'remove'; label: string; onClick: () => void; className?: string }

const ACTION = {
    add: { Icon: Plus, className: 'border-primary/30 text-primary/60 hover:bg-accent' },
    remove: { Icon: Trash2, className: 'border-destructive/30 text-destructive/60 hover:bg-destructive/10' },
} as const
const ADD_BUTTON_SELECTOR = '[data-slot=edit-icon-button][data-action=add]'

const isAfter = (element: HTMLElement, other: HTMLElement) => Boolean(element.compareDocumentPosition(other) & Node.DOCUMENT_POSITION_FOLLOWING)

/**
 * Button that adds or removes an item of the resume. Removing the last item of a list takes the button away with it, and the keyboard focus moves to the add button of that list.
 */
export const EditIconButton: FC<EditIconButtonProps> = ({ action, label, onClick, className }) => {
    const handoffRef = useFocusHandoff((leaving) => {
        const addButtons = [...document.querySelectorAll<HTMLElement>(ADD_BUTTON_SELECTOR)].filter((button) => isAfter(leaving, button))
        return () => addButtons.find(({ isConnected }) => isConnected)
    })

    const { Icon, className: actionClassName } = ACTION[action]

    return (
        <Button
            ref={handoffRef}
            data-slot='edit-icon-button'
            data-action={action}
            type='button'
            variant='ghost'
            size='icon-xs'
            aria-label={label}
            title={label}
            onClick={onClick}
            className={cn('size-5 border-dashed align-middle after:hidden print:hidden', actionClassName, className)}>
            <Icon aria-hidden='true' />
        </Button>
    )
}

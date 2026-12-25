'use client'

import type { FC, FocusEvent, KeyboardEvent } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { isConfirmEnter } from '@shared/lib/keyboard'

export type EditableTextProps = { value: string; label: string; onCommit: (value: string) => void; className?: string }

/**
 * Text that is edited in place and committed when it loses focus. Enter finishes the edit. Surrounding spaces are not part of the value.
 */
export const EditableText: FC<EditableTextProps> = ({ value, label, onCommit, className }) => {
    const handleKeyDown = (event: KeyboardEvent<HTMLSpanElement>) => {
        if (!isConfirmEnter(event)) return

        event.preventDefault()
        event.currentTarget.blur()
    }

    const handleBlur = ({ currentTarget }: FocusEvent<HTMLSpanElement>) => {
        const nextValue = (currentTarget.textContent ?? '').trim()
        const isChanged = nextValue !== value.trim()

        currentTarget.textContent = isChanged ? nextValue : value
        if (isChanged) onCommit(nextValue)
    }

    return (
        <span
            data-slot='editable-text'
            role='textbox'
            aria-label={label}
            contentEditable
            suppressContentEditableWarning
            spellCheck={false}
            onKeyDown={handleKeyDown}
            onBlur={handleBlur}
            className={cn(
                '-mx-0.5 inline-block min-w-6 rounded-sm px-0.5 outline-1 outline-primary/25 outline-dashed focus:bg-accent/40 focus:outline-primary/60 focus:outline-solid print:outline-none!',
                className,
            )}>
            {value}
        </span>
    )
}

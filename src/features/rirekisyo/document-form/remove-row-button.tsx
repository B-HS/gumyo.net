'use client'

import { X } from 'lucide-react'
import type { FC, MouseEvent } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { RIREKISYO_MESSAGES } from '@shared/rirekisyo/messages/ja'

type RemoveRowButtonProps = { position: number; className?: string; onRemove: () => void }

const LIST_SELECTOR = '[data-slot=field-list]'
const ADD_BUTTON_SELECTOR = '[data-slot=field-list-add]'

/** Removes its row of a `SortableFieldList` and moves the focus to the button that adds one, because this button disappears. */
export const RemoveRowButton: FC<RemoveRowButtonProps> = ({ position, className, onRemove }) => {
    const handleClick = ({ currentTarget }: MouseEvent<HTMLButtonElement>) => {
        currentTarget.closest(LIST_SELECTOR)?.querySelector<HTMLElement>(ADD_BUTTON_SELECTOR)?.focus({ preventScroll: true })
        onRemove()
    }

    return (
        <Button
            type='button'
            variant='ghost'
            size='icon-sm'
            aria-label={RIREKISYO_MESSAGES.form.sort.remove(position)}
            className={cn('text-destructive hover:text-destructive', className)}
            onClick={handleClick}>
            <X aria-hidden='true' className='size-4' />
        </Button>
    )
}

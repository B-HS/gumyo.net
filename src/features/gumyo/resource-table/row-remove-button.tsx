'use client'

import { Trash2 } from 'lucide-react'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'

export type RowRemoveButtonProps = {
    label: string
    /** Which row it belongs to. `useRowFocusReturn` finds the button by it. */
    rowId: string | number
    onClick: () => void
}

/** Button with a trash can that asks to delete or revoke a row. */
export const RowRemoveButton: FC<RowRemoveButtonProps> = ({ label, rowId, onClick }) => (
    <Button
        variant='ghost'
        size='bar-icon'
        aria-label={label}
        data-row-action={rowId}
        onClick={onClick}
        className='w-10 text-muted-foreground hover:text-destructive'>
        <Trash2 aria-hidden='true' />
    </Button>
)

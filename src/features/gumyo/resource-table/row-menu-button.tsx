'use client'

import { Ellipsis } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'

export type RowMenuButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'className' | 'children'> & {
    'aria-label': string
    /** Which row it belongs to. `useRowFocusReturn` finds the button by it. */
    'rowId': string | number
}

/** Button with three dots that opens the menu of a row. Pass it as the `trigger` of `ActionMenu`. */
export const RowMenuButton: FC<RowMenuButtonProps> = ({ rowId, ...props }) => (
    <Button {...props} variant='ghost' size='bar-icon' data-row-action={rowId} className='w-10 text-muted-foreground hover:text-foreground'>
        <Ellipsis aria-hidden='true' />
    </Button>
)

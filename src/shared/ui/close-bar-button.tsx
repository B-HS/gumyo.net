import { X } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { BAR_CELL_STATE_CLASS, BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'

export type CloseBarButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'aria-label'> & {
    label: string
}

export const CloseBarButton: FC<CloseBarButtonProps> = ({ label, className, ...props }) => (
    <Button
        data-slot='close-bar-button'
        type='button'
        variant='ghost'
        size='bar-icon'
        aria-label={label}
        className={cn(BAR_LINE_CLASS.start, BAR_CELL_STATE_CLASS.IDLE, className)}
        {...props}>
        <X aria-hidden='true' />
    </Button>
)

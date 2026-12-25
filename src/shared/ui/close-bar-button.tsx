import { X } from 'lucide-react'
import type { ComponentProps, FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { BarLine } from '@shared/ui/bar-button'
import { BAR_CELL_STATE_CLASS, BAR_LINE_CLASS } from '@shared/ui/bar-cell-class.constant'

export type CloseBarButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'aria-label'> & {
    label: string
    line?: BarLine
}

export const CloseBarButton: FC<CloseBarButtonProps> = ({ label, line = 'start', className, ...props }) => (
    <Button
        data-slot='close-bar-button'
        type='button'
        variant='ghost'
        size='bar-icon'
        aria-label={label}
        className={cn(BAR_LINE_CLASS[line], BAR_CELL_STATE_CLASS.IDLE, className)}
        {...props}>
        <X aria-hidden='true' />
    </Button>
)

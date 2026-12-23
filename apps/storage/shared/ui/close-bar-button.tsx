import type { ComponentProps, FC } from 'react'
import { XIcon } from '@phosphor-icons/react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@shared/util/utils'

type CloseBarButtonProps = Omit<ComponentProps<typeof Button>, 'variant' | 'size' | 'children' | 'aria-label'> & { label: string }

const CloseBarButton: FC<CloseBarButtonProps> = ({ label, className, ...props }) => (
    <Button type='button' variant='ghost' size='bar-icon' aria-label={label} className={cn('border-s border-border', className)} {...props}>
        <XIcon aria-hidden='true' />
    </Button>
)

export { CloseBarButton }

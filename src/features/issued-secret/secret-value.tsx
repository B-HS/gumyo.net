import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

/** A secret as it is, in a box that one press selects whole. */
export const SecretValue: FC<Omit<ComponentProps<'code'>, 'translate'>> = ({ className, ...props }) => (
    <code
        translate='no'
        className={cn('block border border-border bg-muted/40 px-2.5 py-2 font-mono text-xs leading-4 break-all select-all', className)}
        {...props}
    />
)

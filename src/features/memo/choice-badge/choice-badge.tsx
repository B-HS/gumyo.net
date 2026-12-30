import type { ComponentProps, FC } from 'react'
import { badgeVariants } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import { COARSE_POINTER_TOUCH_TARGET } from '@shared/constants/touch-target'

type ChoiceBadgeProps = Pick<ComponentProps<'button'>, 'aria-label' | 'onClick' | 'children' | 'className'> & {
    isChosen: boolean
    /** For a choice that is on without being chosen, as a tag that is shut out. */
    isPressed?: boolean
}

/** A badge that is pressed to choose what it names. */
export const ChoiceBadge: FC<ChoiceBadgeProps> = ({ isChosen, isPressed = isChosen, className, ...button }) => (
    <button
        type='button'
        aria-pressed={isPressed}
        className={cn(
            badgeVariants({ variant: isChosen ? 'default' : 'outline' }),
            'relative min-w-0 outline-none focus-visible:border-ring',
            COARSE_POINTER_TOUCH_TARGET,
            className,
        )}
        {...button}
    />
)

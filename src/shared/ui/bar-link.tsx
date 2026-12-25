import type { FC, ReactElement } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'

export type BarLinkProps = { isActive: boolean; variant?: 'filter' | 'tab'; className?: string; children: ReactElement }

const VARIANT = {
    filter: {
        size: 'bar-sm',
        current: 'true',
        className: 'lg:px-3',
        activeClassName: BAR_CELL_STATE_CLASS.CURRENT,
    },
    tab: {
        size: 'bar',
        current: 'page',
        className: 'px-3.5',
        activeClassName: 'bg-card font-semibold text-foreground shadow-[inset_0_-1px_0_0_var(--sp-foreground)] hover:bg-card',
    },
} as const

export const BarLink: FC<BarLinkProps> = ({ isActive, variant = 'filter', className, children }) => {
    const { size, current, className: variantClassName, activeClassName } = VARIANT[variant]

    return (
        <Button
            data-slot='bar-link'
            asChild
            variant='ghost'
            size={size}
            aria-current={isActive ? current : undefined}
            className={cn(variantClassName, isActive ? activeClassName : BAR_CELL_STATE_CLASS.IDLE, className)}>
            {children}
        </Button>
    )
}

import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type BottomBarProps = { status?: ReactNode; actions?: ReactNode; placement?: 'screen' | 'section'; className?: string }

const HEIGHT_CLASS_NAME = {
    screen: 'h-sub-bar',
    section: 'h-9',
} as const satisfies Record<NonNullable<BottomBarProps['placement']>, string>

export const BottomBar: FC<BottomBarProps> = ({ status, actions, placement = 'screen', className }) => (
    <div
        data-slot='bottom-bar'
        className={cn(
            'flex shrink-0 items-stretch justify-between border-t border-border bg-card print:hidden',
            HEIGHT_CLASS_NAME[placement],
            className,
        )}>
        <div className='flex min-w-0 flex-1 items-center gap-2.5 px-3.5'>{status}</div>
        {actions ? <div className='flex shrink-0 items-stretch'>{actions}</div> : null}
    </div>
)

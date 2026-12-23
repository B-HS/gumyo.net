import type { FC, PropsWithChildren } from 'react'
import { cn } from '@/shared/lib/utils'

export type SubBarProps = PropsWithChildren<{
    className?: string
}>

export const SubBar: FC<SubBarProps> = ({ className, children }) => (
    <div
        className={cn(
            'flex min-h-sub-bar shrink-0 [scrollbar-width:none] items-stretch gap-px overflow-x-auto bg-seam *:shrink-0 print:hidden [&::-webkit-scrollbar]:hidden',
            className,
        )}>
        {children}
        <div aria-hidden className='min-w-0 flex-1 bg-background' />
    </div>
)

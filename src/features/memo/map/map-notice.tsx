import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

/** Stands where a map would be and says why there is none. */
export const MapNotice: FC<{ children?: ReactNode; className?: string }> = ({ children, className }) => (
    <div data-slot='map' className={cn('flex min-h-0 min-w-0 items-center justify-center bg-muted/40 p-4', className)}>
        <p className='text-xs text-muted-foreground'>{children}</p>
    </div>
)

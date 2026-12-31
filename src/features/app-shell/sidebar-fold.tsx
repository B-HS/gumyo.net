import type { FC, PropsWithChildren } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type SidebarFoldProps = PropsWithChildren<{ isFolded: boolean }>

/** Rows that the collapsed sidebar has no room for. They fold away in step with its width, so that the rows below slide instead of jumping. */
export const SidebarFold: FC<SidebarFoldProps> = ({ isFolded, children }) => (
    <div
        inert={isFolded}
        aria-hidden={isFolded || undefined}
        className={cn('grid shrink-0 transition-[grid-template-rows] duration-180 ease-standard', isFolded ? 'grid-rows-[0fr]' : 'grid-rows-[1fr]')}>
        <div className='flex min-h-0 min-w-0 flex-col overflow-clip'>{children}</div>
    </div>
)

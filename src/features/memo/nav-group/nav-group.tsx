import type { FC, PropsWithChildren, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'

type NavGroupProps = PropsWithChildren<{ label?: string; isLabelHidden?: boolean; end?: ReactNode }>

/** Rows of the sidebar that belong together. `isLabelHidden` keeps the name for screen readers only, for the narrow sidebar. The line of the name stays, so that the icons below do not move. */
export const NavGroup: FC<NavGroupProps> = ({ label, isLabelHidden = false, end, children }) => (
    <section aria-label={label} data-slot='nav-group' className='flex shrink-0 flex-col border-b border-sidebar-border'>
        {label ? (
            <div
                inert={isLabelHidden}
                aria-hidden={isLabelHidden || undefined}
                className={cn(
                    'flex h-7 shrink-0 items-stretch justify-between overflow-clip ps-4 transition-opacity duration-180 ease-standard',
                    isLabelHidden && 'opacity-0',
                )}>
                <span className='flex items-center whitespace-nowrap text-2xs leading-normal font-medium text-muted-foreground'>{label}</span>
                {end ? <div className='flex items-stretch'>{end}</div> : null}
            </div>
        ) : null}
        {children}
    </section>
)

import type { FC, PropsWithChildren, ReactNode } from 'react'

type NavGroupProps = PropsWithChildren<{ label?: string; isLabelHidden?: boolean; end?: ReactNode }>

/** Rows of the sidebar that belong together. `isLabelHidden` keeps the name for screen readers only, for the narrow sidebar. */
export const NavGroup: FC<NavGroupProps> = ({ label, isLabelHidden = false, end, children }) => (
    <section aria-label={label} data-slot='nav-group' className='flex shrink-0 flex-col border-b border-sidebar-border'>
        {label && !isLabelHidden ? (
            <div className='flex h-7 shrink-0 items-stretch justify-between ps-3.5'>
                <span className='flex items-center text-2xs leading-normal font-medium text-muted-foreground'>{label}</span>
                {end ? <div className='flex items-stretch'>{end}</div> : null}
            </div>
        ) : null}
        {children}
    </section>
)

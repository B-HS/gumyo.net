import type { FC, ReactNode } from 'react'
import { BarStrip } from '@shared/ui/bar-strip'

export type SiteHeaderProps = { brand: ReactNode; children?: ReactNode; end?: ReactNode }

export const SiteHeader: FC<SiteHeaderProps> = ({ brand, children, end }) => (
    <header
        data-slot='site-header'
        data-sticky-chrome='header'
        className='sticky top-0 z-30 flex h-header-mobile shrink-0 items-stretch justify-between border-b border-border bg-sidebar md:h-header print:hidden'>
        <BarStrip data-slot='site-header-scroll' className='h-full flex-1'>
            {brand}
            {children}
        </BarStrip>
        {end ? (
            <div data-slot='site-header-actions' className='flex h-full shrink-0 items-stretch'>
                {end}
            </div>
        ) : null}
    </header>
)

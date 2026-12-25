import type { FC, ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BarStrip } from '@shared/ui/bar-strip'

export type SiteHeaderProps = { brand: ReactNode; children?: ReactNode; end?: ReactNode; className?: string }

export const SiteHeader: FC<SiteHeaderProps> = ({ brand, children, end, className }) => (
    <header
        data-slot='site-header'
        data-sticky-chrome='header'
        className={cn(
            'sticky top-0 z-30 flex h-header-mobile shrink-0 items-stretch justify-between border-b border-border bg-sidebar md:h-header print:hidden',
            className,
        )}>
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

import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type SiteMainProps = ComponentProps<'main'>

const BOTTOM_BAR_END_CLASS = [
    'has-[>:is([data-slot=bottom-bar],[data-slot=page-nav]):last-child]:mb-0',
    'has-[>[data-slot=page-frame]:last-child>:is([data-slot=bottom-bar],[data-slot=page-nav]):last-child]:mb-0',
]

/**
 * Body of a public page. It cuts the last pixel, where the closing line of a list would double the top line of the footer. A page that ends with a bottom bar keeps it.
 */
export const SiteMain: FC<SiteMainProps> = ({ className, children, ...props }) => (
    <main data-slot='site-main' {...props} className='flex flex-1 flex-col overflow-y-clip'>
        <div data-slot='site-main-frame' className={cn('-mb-px flex flex-1 flex-col', BOTTOM_BAR_END_CLASS, className)}>
            {children}
        </div>
    </main>
)

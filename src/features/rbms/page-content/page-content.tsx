import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'

export type PageContentProps = ComponentProps<'div'>

/**
 * Content of a `PageFrame`. It fades while a link with `LinkPending` in that frame, also one in its page bar, loads the next page.
 * Pass its ref as `nextFocusRef` to `RbmsLoadError` to keep the keyboard focus after a retry.
 */
export const PageContent: FC<PageContentProps> = ({ className, ...props }) => (
    <div
        data-slot='page-content'
        tabIndex={-1}
        {...props}
        className={cn(
            'flex min-w-0 grow flex-col transition-opacity duration-150 ease-standard outline-none in-[[data-slot=page-frame]:has([data-nav-pending])]:opacity-60',
            className,
        )}
    />
)

import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { Link } from '@shared/i18n/navigation'
import { LinkPending } from '@shared/ui/link-pending'

export type RowLinkProps = ComponentProps<typeof Link>

/**
 * Link in a row of a list. It is not prefetched, because the pages behind the rows read the hub one by one.
 * `PageContent` fades while the page behind it loads.
 */
export const RowLink: FC<RowLinkProps> = ({ className, children, ...props }) => (
    <Link prefetch={false} {...props} className={cn('outline-none hover:underline focus-visible:ring-1 focus-visible:ring-ring', className)}>
        {children}
        <LinkPending />
    </Link>
)

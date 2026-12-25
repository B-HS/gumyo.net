import type { FC, PropsWithChildren } from 'react'
import { PaginationLink } from '@sharpening/core/components/pagination'
import { cn } from '@sharpening/core/lib/cn'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LinkPending } from '@shared/ui/link-pending'
import { PageNavItem } from '@shared/ui/page-nav-item.client'

export type PageNavLinkProps = PropsWithChildren<{
    target: { href: string } | { onSelect: () => void }
    label: string
    rel?: 'prev' | 'next'
    isActive?: boolean
    isDisabled?: boolean
    prefetch?: boolean
    linkComponent: LinkComponentType
    itemClassName?: string
    className?: string
}>

/**
 * One cell of the page bar. It is blocked with `aria-disabled`, so a button that leads to the first or last page keeps the focus.
 */
export const PageNavLink: FC<PageNavLinkProps> = ({
    target,
    label,
    rel,
    isActive = false,
    isDisabled = false,
    prefetch,
    linkComponent: LinkComponent,
    itemClassName,
    className,
    children,
}) => {
    const href = 'href' in target && !isDisabled ? target.href : undefined
    const isPressable = !isActive && !isDisabled

    return (
        <PageNavItem hasLink={href !== undefined} className={itemClassName}>
            <PaginationLink
                asChild
                isActive={isActive}
                aria-label={label}
                aria-disabled={isDisabled || undefined}
                className={cn(
                    'gap-1 focus-visible:border-border focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset aria-disabled:pointer-events-none aria-disabled:*:opacity-40',
                    className,
                )}>
                {href === undefined ? (
                    <button type='button' onClick={'onSelect' in target && isPressable ? target.onSelect : undefined}>
                        {children}
                    </button>
                ) : (
                    <LinkComponent href={href} rel={rel} prefetch={prefetch}>
                        {children}
                        <LinkPending />
                    </LinkComponent>
                )}
            </PaginationLink>
        </PageNavItem>
    )
}

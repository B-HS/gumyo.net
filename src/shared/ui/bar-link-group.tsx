import Link from 'next/link'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { BarLink, type BarLinkProps } from '@shared/ui/bar-link'
import { BarStrip } from '@shared/ui/bar-strip'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LinkPending } from '@shared/ui/link-pending'

export type BarLinkGroupItem = {
    value: string
    label: string
    href: string
    count?: number
    lang?: string
    /** Replaces the `rel` of the group for this item. */
    rel?: string
}
export type BarLinkGroupProps = {
    label: string
    items: readonly BarLinkGroupItem[]
    value?: string
    variant?: BarLinkProps['variant']
    /** `nofollow` for filters whose results search engines must not list. */
    rel?: string
    linkComponent?: LinkComponentType
    className?: string
    itemClassName?: string
}

const TAB_BAR_CLASS = 'h-9 shrink-0 border-b border-border bg-muted/35'

export const BarLinkGroup: FC<BarLinkGroupProps> = ({
    label,
    items,
    value,
    variant = 'filter',
    rel,
    linkComponent: LinkComponent = Link,
    className,
    itemClassName,
}) => (
    <nav data-slot='bar-link-group' aria-label={label} className={cn('flex min-w-0 items-stretch', variant === 'tab' && TAB_BAR_CLASS, className)}>
        <BarStrip className='flex-1'>
            {items.map((item) => (
                <BarLink key={item.value} isActive={item.value === value} variant={variant} className={cn('border-e border-border', itemClassName)}>
                    <LinkComponent href={item.href} rel={item.rel ?? rel} lang={item.lang} scroll={false} prefetch={false}>
                        {item.label}
                        {item.count === undefined ? null : (
                            <>
                                {' '}
                                <span className='font-mono text-3xs tabular-nums opacity-70'>{item.count}</span>
                            </>
                        )}
                        <LinkPending />
                    </LinkComponent>
                </BarLink>
            ))}
        </BarStrip>
    </nav>
)

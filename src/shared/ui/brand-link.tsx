import Link from 'next/link'
import type { ComponentProps, FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { SITE_TRACK } from '@shared/constants/site-track'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type BrandLinkProps = Omit<ComponentProps<'a'>, 'children' | 'href'> & {
    name: string
    shortName?: string
    href?: string
    variant?: 'header' | 'sidebar'
    linkComponent?: LinkComponentType
}

const VARIANT_CLASS = {
    header: `flex h-full shrink-0 items-center border-e border-border px-3.5 transition-colors hover:bg-muted/60 ${SITE_TRACK.RAIL}`,
    sidebar: 'block min-w-0',
} as const

export const BrandLink: FC<BrandLinkProps> = ({
    name,
    shortName,
    href = '/',
    variant = 'header',
    linkComponent: LinkComponent = Link,
    className,
    ...props
}) => (
    <LinkComponent
        data-slot='brand-link'
        href={href}
        aria-label={name}
        className={cn(
            'font-mono text-xs font-semibold tracking-tight text-foreground uppercase outline-none focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring',
            VARIANT_CLASS[variant],
            className,
        )}
        {...props}>
        {shortName ? <span className='block truncate leading-normal md:hidden'>{shortName}</span> : null}
        <span className={cn('block truncate leading-normal', shortName && 'max-md:hidden')}>{name}</span>
    </LinkComponent>
)

import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { typographyVariants } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { LIST_ROW_LINK_CLASS } from '@shared/ui/list-row-link.constant'

export type FactTile = {
    id: string
    label: ReactNode
    value: ReactNode
    isMono?: boolean
    isMuted?: boolean
    href?: string
    className?: string
}
export type FactTilesProps = {
    items: readonly FactTile[]
    size?: 'related' | 'value' | 'key'
    linkComponent?: LinkComponentType
    className?: string
}

const TILE_CLASS_NAMES = {
    related: 'min-h-16 pt-3.5 pb-2.5',
    value: 'justify-between py-3',
    key: 'justify-between py-3',
} as const satisfies Record<NonNullable<FactTilesProps['size']>, string>

const VALUE_CLASS_NAMES = {
    related: 'text-xs leading-4 font-semibold text-foreground tabular-nums',
    value: cn(typographyVariants({ variant: 'submetric' }), '**:[font-family:inherit]'),
    key: cn(typographyVariants({ variant: 'metric' }), '**:[font-family:inherit]'),
} as const satisfies Record<NonNullable<FactTilesProps['size']>, string>

const VALUE_PIECE_CLASS_NAMES =
    '[&_:is([data-slot=timestamp],[data-slot=count-text],[data-slot=ratio-text],[data-slot=percent-text])]:text-[length:inherit] **:data-[slot=timestamp]:text-inherit'

export const FactTiles: FC<FactTilesProps> = ({ items, size = 'related', linkComponent: LinkComponent = Link, className }) => (
    <dl data-slot='fact-tiles' className={cn('grid gap-px border-border bg-border bg-clip-padding', className)}>
        {items.map(({ id, label, value, isMono = false, isMuted = false, href, className: itemClassName }) => (
            <div
                key={id}
                className={cn(
                    'flex min-w-0 flex-col gap-1 bg-card px-3.5',
                    TILE_CLASS_NAMES[size],
                    href && 'relative transition-colors hover:bg-[color-mix(in_oklab,var(--sp-muted)_60%,var(--sp-card))]',
                    itemClassName,
                )}>
                <dt className='text-2xs leading-4 text-muted-foreground'>
                    {href ? (
                        <LinkComponent href={href} className={LIST_ROW_LINK_CLASS}>
                            {label}
                        </LinkComponent>
                    ) : (
                        label
                    )}
                </dt>
                <dd
                    className={cn(
                        VALUE_CLASS_NAMES[size],
                        VALUE_PIECE_CLASS_NAMES,
                        'min-w-0 wrap-anywhere',
                        isMono && 'font-mono',
                        isMuted && 'text-muted-foreground **:text-inherit',
                    )}>
                    {value}
                </dd>
            </div>
        ))}
    </dl>
)

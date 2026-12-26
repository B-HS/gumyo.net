import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { typographyVariants } from '@sharpening/core/components/typography'
import { cn } from '@sharpening/core/lib/cn'
import { LIST_ROW_LINK_CLASS } from '@shared/ui/list-row-link.constant'

export type FactTile = {
    id: string
    label: ReactNode
    value: ReactNode
    /** Explains the value under it. */
    hint?: ReactNode
    isMono?: boolean
    isMuted?: boolean
    href?: string
    className?: string
}
export type FactTilesProps = {
    items: readonly FactTile[]
    label?: string
    size?: 'related' | 'value' | 'key'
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

export const FactTiles: FC<FactTilesProps> = ({ items, label: listLabel, size = 'related', className }) => {
    const hasHint = items.some(({ hint }) => hint)

    return (
        <dl data-slot='fact-tiles' aria-label={listLabel} className={cn('grid gap-px border-border bg-border bg-clip-padding', className)}>
            {items.map(({ id, label, value, hint, isMono = false, isMuted = false, href, className: itemClassName }) => (
                <div
                    key={id}
                    className={cn(
                        'flex min-w-0 flex-col gap-1 bg-card px-3.5',
                        TILE_CLASS_NAMES[size],
                        hasHint && 'justify-start',
                        href && 'relative transition-colors hover:bg-[color-mix(in_oklab,var(--sp-muted)_60%,var(--sp-card))]',
                        itemClassName,
                    )}>
                    <dt className='text-2xs leading-4 text-muted-foreground'>
                        {href ? (
                            <Link href={href} className={LIST_ROW_LINK_CLASS}>
                                {label}
                            </Link>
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
                    {hint ? <dd className='min-w-0 text-2xs leading-4 wrap-anywhere text-muted-foreground'>{hint}</dd> : null}
                </div>
            ))}
        </dl>
    )
}

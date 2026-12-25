import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { FactTiles } from '@shared/ui/fact-tiles'
import type { LogProfileInfoItem } from '@widgets/blog/log/log-profile-info-items'
import { LogProfileLink } from '@widgets/blog/log/log-profile-link'

export type LogProfileFactsProps = { items: readonly LogProfileInfoItem[]; className?: string }

const TILE_CLASS = {
    BASE: 'md:min-h-0',
    FIXED: 'xl:w-bar-cell xl:shrink-0 xl:border-e xl:border-border',
    LAST: 'odd:col-span-2 xl:flex-1',
} as const

export const LogProfileFacts: FC<LogProfileFactsProps> = ({ items, className }) => (
    <FactTiles
        items={items.map(({ id, label, value, href, isMono, Icon }, index) => ({
            id,
            isMono,
            className: cn(TILE_CLASS.BASE, index === items.length - 1 ? TILE_CLASS.LAST : TILE_CLASS.FIXED),
            label: (
                <span className='inline-flex items-center gap-1.5'>
                    <Icon aria-hidden='true' className='size-3 shrink-0' />
                    {label}
                </span>
            ),
            value: (
                <span className='-mb-1 block truncate pb-1'>
                    {href ? <LogProfileLink href={href}>{formatLinkHost(href)}</LogProfileLink> : value}
                </span>
            ),
        }))}
        className={cn('min-w-0 grid-cols-2 xl:flex xl:gap-0 xl:bg-card', className)}
    />
)

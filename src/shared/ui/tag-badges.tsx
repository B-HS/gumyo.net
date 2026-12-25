import Link from 'next/link'
import type { FC } from 'react'
import { Badge, badgeVariants } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'
import { formatCount } from '@shared/ui/format-count'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type TagBadgesProps = {
    label: string
    tags: readonly { id: string; label: string; href?: string; count?: number }[]
    linkComponent?: LinkComponentType
    className?: string
}

const TAG_CLASS_NAME = 'min-w-0 font-mono'

export const TagBadges: FC<TagBadgesProps> = ({ label: listLabel, tags, linkComponent: LinkComponent = Link, className }) => (
    <ul data-slot='tag-badges' aria-label={listLabel} className={cn('flex min-w-0 flex-wrap gap-1.5', className)}>
        {tags.map(({ id, label, href, count }) => {
            const tagClassName = cn(TAG_CLASS_NAME, count !== undefined && 'gap-1.5')
            const text = (
                <>
                    <span className='truncate leading-normal'>#{label}</span>
                    {count === undefined ? null : (
                        <>
                            {' '}
                            <span className='shrink-0 text-muted-foreground'>{formatCount(count)}</span>
                        </>
                    )}
                </>
            )

            return (
                <li key={id} className='flex max-w-full min-w-0'>
                    {href ? (
                        <LinkComponent
                            href={href}
                            className={cn(
                                badgeVariants({ variant: 'outline' }),
                                tagClassName,
                                'transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring',
                            )}>
                            {text}
                        </LinkComponent>
                    ) : (
                        <Badge variant='outline' className={tagClassName}>
                            {text}
                        </Badge>
                    )}
                </li>
            )
        })}
    </ul>
)

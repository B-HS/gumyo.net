import Link from 'next/link'
import type { ElementType, FC } from 'react'
import { Badge, badgeVariants } from '@sharpening/core/components/badge'
import { cn } from '@sharpening/core/lib/cn'

export type TagBadgesProps = {
    label: string
    tags: readonly { id: string; label: string; href?: string }[]
    linkComponent?: ElementType
    className?: string
}

const TAG_CLASS_NAME = 'min-w-0 font-mono'

export const TagBadges: FC<TagBadgesProps> = ({ label: listLabel, tags, linkComponent: LinkComponent = Link, className }) => (
    <ul data-slot='tag-badges' aria-label={listLabel} className={cn('flex min-w-0 flex-wrap gap-1.5', className)}>
        {tags.map(({ id, label, href }) => {
            const text = <span className='truncate leading-normal'>#{label}</span>

            return (
                <li key={id} className='flex max-w-full min-w-0'>
                    {href ? (
                        <LinkComponent
                            href={href}
                            className={cn(
                                badgeVariants({ variant: 'outline' }),
                                TAG_CLASS_NAME,
                                'transition-colors outline-none hover:bg-muted/60 focus-visible:border-ring',
                            )}>
                            {text}
                        </LinkComponent>
                    ) : (
                        <Badge variant='outline' className={TAG_CLASS_NAME}>
                            {text}
                        </Badge>
                    )}
                </li>
            )
        })}
    </ul>
)

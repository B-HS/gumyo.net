import type { FC } from 'react'
import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import type { LinkTargetProps } from '@shared/ui/bar-button'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type SectionMoreLinkProps = LinkTargetProps & {
    href: string
    label: string
    ariaLabel?: string
    variant: 'cell' | 'foot'
    linkComponent?: LinkComponentType
    className?: string
}

const VARIANT_CLASS_NAME = {
    cell: 'min-w-20 border-s px-2.5',
    foot: 'h-9 w-full justify-between border-t bg-card px-3.5',
} as const satisfies Record<SectionMoreLinkProps['variant'], string>

export const SectionMoreLink: FC<SectionMoreLinkProps> = ({
    href,
    label,
    ariaLabel,
    variant,
    linkComponent: LinkComponent = Link,
    className,
    ...linkProps
}) => (
    <Button
        asChild
        variant='ghost'
        size='bar-sm'
        className={cn('border-border text-muted-foreground hover:text-foreground', VARIANT_CLASS_NAME[variant], className)}>
        <LinkComponent {...linkProps} href={href} aria-label={ariaLabel} data-slot='section-more-link'>
            <span className='min-w-0 truncate leading-normal'>{label}</span>
            <ArrowRight aria-hidden='true' className='size-3' />
        </LinkComponent>
    </Button>
)

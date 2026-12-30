import { House } from 'lucide-react'
import Link from 'next/link'
import type { FC } from 'react'
import { Button } from '@sharpening/core/components/button'
import type { LinkComponentType } from '@shared/ui/link-component.type'

type HomeButtonProps = {
    label: string
    href?: string
    /** `outline` stands beside the retry button of a failed screen. */
    variant?: 'default' | 'outline'
    linkComponent?: LinkComponentType
    prefetch?: boolean
}

/** Way back to the start of a site from a screen that is missing or could not be loaded. */
export const HomeButton: FC<HomeButtonProps> = ({ label, href = '/', variant = 'default', linkComponent: LinkTag = Link, ...linkProps }) => (
    <Button asChild variant={variant} size={variant === 'outline' ? 'sm' : 'default'}>
        <LinkTag {...linkProps} href={href}>
            <House aria-hidden='true' />
            {label}
        </LinkTag>
    </Button>
)

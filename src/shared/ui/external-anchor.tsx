import { ExternalLink } from 'lucide-react'
import type { ComponentProps, FC } from 'react'

export type ExternalAnchorProps = Omit<ComponentProps<'a'>, 'href' | 'target' | 'rel'> & { href: string; newTabHint: string }

export const ExternalAnchor: FC<ExternalAnchorProps> = ({ href, newTabHint, children, ...props }) => (
    <a data-slot='external-anchor' {...props} href={href} target='_blank' rel='noopener noreferrer'>
        {children}
        <ExternalLink aria-hidden='true' />
        <span className='sr-only print:hidden'>{newTabHint}</span>
    </a>
)

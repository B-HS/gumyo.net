import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'
import { ExternalAnchor } from '@shared/ui/external-anchor'

export type ViewerLinkProps = {
    href: string
    children: ReactNode
    /** Shown instead of the link when the stored address may not become one. */
    fallback?: ReactNode
}

export const ViewerLink: FC<ViewerLinkProps> = ({ href, children, fallback = children }) => {
    const t = useTranslations('common')

    if (!isSafeLinkUrl(href)) return <span className='wrap-anywhere'>{fallback}</span>

    return (
        <ExternalAnchor
            href={href}
            newTabHint={t('newTab')}
            className='font-medium wrap-anywhere text-foreground underline decoration-border underline-offset-4 hover:decoration-foreground [&_svg]:ms-1 [&_svg]:inline-block [&_svg]:size-3 [&_svg]:align-[-0.125em]'>
            {children}
        </ExternalAnchor>
    )
}

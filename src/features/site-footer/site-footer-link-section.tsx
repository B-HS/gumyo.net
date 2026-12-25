import Link from 'next/link'
import { useId, type FC, type ReactNode } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import { formatLinkHost } from '@shared/lib/format-link-host'
import { ExternalAnchor } from '@shared/ui/external-anchor'
import { LineGrid } from '@shared/ui/line-grid'
import type { LinkComponentType } from '@shared/ui/link-component.type'
import { SectionBar } from '@shared/ui/section-bar'

export type SiteFooterLinkSectionProps = {
    title: string
    eyebrow?: string
    links: readonly { href: string; label: string; icon?: ReactNode; isExternal?: boolean }[]
    gridClassName?: string
    hostClassName?: string
    newTabHint?: string
    linkComponent?: LinkComponentType
}

const ROW_CLASS =
    'relative flex min-w-0 flex-1 items-center gap-2.5 px-3.5 text-muted-foreground transition-colors outline-none hover:bg-muted/45 hover:text-foreground focus-visible:ring-1 focus-visible:ring-inset focus-visible:ring-ring [&>svg]:ms-auto [&>svg]:size-3 [&>svg]:shrink-0'

/**
 * Titled grid of 36px footer links. `gridClassName` sets the columns, `hostClassName` the widths at which the address appears.
 */
export const SiteFooterLinkSection: FC<SiteFooterLinkSectionProps> = ({
    title,
    eyebrow,
    links,
    gridClassName,
    hostClassName,
    newTabHint = '',
    linkComponent: LinkComponent = Link,
}) => {
    const titleId = useId()

    return (
        <nav data-slot='site-footer-link-section' aria-labelledby={titleId} className='flex min-w-0 flex-col bg-sidebar'>
            <SectionBar variant='rail' title={title} titleId={titleId} eyebrow={eyebrow} count={links.length} />
            <LineGrid frameClassName='bg-sidebar' className={gridClassName}>
                {links.map(({ href, label, icon, isExternal = false }) => {
                    const content = (
                        <>
                            {icon ? (
                                <span aria-hidden='true' className='flex shrink-0 [&_svg]:size-3.5'>
                                    {icon}
                                </span>
                            ) : null}
                            <span className='min-w-0 truncate text-xs leading-normal font-medium text-foreground'>{label}</span>
                            {hostClassName ? (
                                <span className={cn('hidden min-w-0 flex-1 truncate text-end font-mono text-2xs leading-normal', hostClassName)}>
                                    {formatLinkHost(href)}
                                </span>
                            ) : null}
                        </>
                    )

                    return (
                        <li key={href} className='flex h-9 min-w-0'>
                            {isExternal ? (
                                <ExternalAnchor href={href} newTabHint={newTabHint} className={ROW_CLASS}>
                                    {content}
                                </ExternalAnchor>
                            ) : (
                                <LinkComponent href={href} className={ROW_CLASS}>
                                    {content}
                                </LinkComponent>
                            )}
                        </li>
                    )
                })}
            </LineGrid>
        </nav>
    )
}

import Link from 'next/link'
import type { FC, ReactNode } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { SiteFooterLinkSection, type SiteFooterLinkSectionProps } from '@features/site-footer/site-footer-link-section'
import { SITE_SPLIT } from '@shared/constants/site-track'
import { getKstYear } from '@shared/lib/date'
import { BAR_CELL_STATE_CLASS } from '@shared/ui/bar-cell-class.constant'
import { ExternalAnchor } from '@shared/ui/external-anchor'
import type { LinkComponentType } from '@shared/ui/link-component.type'

export type SiteFooterLink = SiteFooterLinkSectionProps['links'][number]
export type SiteFooterSection = Omit<SiteFooterLinkSectionProps, 'newTabHint' | 'linkComponent'> & { id: string }
export type SiteFooterProps = {
    owner: string
    ownerHref?: string
    tagline?: ReactNode
    navLabel?: string
    links?: readonly SiteFooterLink[]
    sections?: readonly SiteFooterSection[]
    newTabHint?: string
    linkComponent?: LinkComponentType
    className?: string
}

export const SiteFooter: FC<SiteFooterProps> = ({
    owner,
    ownerHref,
    tagline,
    navLabel,
    links = [],
    sections = [],
    newTabHint = '',
    linkComponent: LinkComponent = Link,
    className,
}) => {
    const shownSections = sections.filter((section) => section.links.length > 0)

    return (
        <footer data-slot='site-footer' className={cn('shrink-0 bg-sidebar text-2xs text-muted-foreground', className)}>
            {shownSections.length > 0 ? (
                <div
                    className={cn(
                        'grid gap-px border-t border-border bg-border bg-clip-padding',
                        shownSections.length > 1 && ['md:grid-cols-2', SITE_SPLIT.XL_RAIL_CELL_GRID],
                    )}>
                    {shownSections.map(({ id, ...section }) => (
                        <SiteFooterLinkSection key={id} {...section} newTabHint={newTabHint} linkComponent={LinkComponent} />
                    ))}
                </div>
            ) : null}
            <div data-slot='site-footer-bar' className='flex h-9 items-stretch justify-between border-t border-border'>
                <div className='flex min-w-0 items-center gap-3 px-3.5'>
                    <p className='flex min-w-0 items-baseline leading-normal md:shrink-0'>
                        <span className='me-1 shrink-0'>
                            &copy; <span className='font-mono tabular-nums'>{getKstYear()}</span>
                        </span>
                        {ownerHref ? (
                            <LinkComponent href={ownerHref} className='min-w-0 truncate transition-colors hover:text-foreground'>
                                {owner}
                            </LinkComponent>
                        ) : (
                            <span className='min-w-0 truncate'>{owner}</span>
                        )}
                    </p>
                    {tagline ? <div className='min-w-0 truncate leading-normal max-md:hidden'>{tagline}</div> : null}
                </div>
                {links.length > 0 ? (
                    <nav aria-label={navLabel} className='flex shrink-0 items-stretch'>
                        {links.map(({ href, label, icon, isExternal = false }) => {
                            const content = (
                                <>
                                    {icon ? (
                                        <span aria-hidden='true' className='flex'>
                                            {icon}
                                        </span>
                                    ) : null}
                                    {label}
                                </>
                            )

                            return (
                                <Button
                                    key={href}
                                    asChild
                                    variant='ghost'
                                    size='bar-sm'
                                    className={cn('relative min-w-20 border-s border-border', BAR_CELL_STATE_CLASS.IDLE)}>
                                    {isExternal ? (
                                        <ExternalAnchor href={href} newTabHint={newTabHint}>
                                            {content}
                                        </ExternalAnchor>
                                    ) : (
                                        <LinkComponent href={href}>{content}</LinkComponent>
                                    )}
                                </Button>
                            )
                        })}
                    </nav>
                ) : null}
            </div>
        </footer>
    )
}

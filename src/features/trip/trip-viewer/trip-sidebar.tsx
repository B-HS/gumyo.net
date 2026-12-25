'use client'

import { ExternalLinkIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import type { TripDestinationView, TripFlight, TripLodging, TripSidebarLink } from '@entities/trip/trip/trip.type'
import { CompletionProgress } from '@features/trip/trip-viewer/completion-progress'
import { FlightItem } from '@features/trip/trip-viewer/flight-item'
import { ViewerLink } from '@features/trip/trip-viewer/viewer-link'
import { formatDateOnly } from '@shared/lib/date-only'
import { countryName } from '@shared/trip/constants/countries'
import { isSafeLinkUrl } from '@shared/trip/lib/is-safe-link-url'
import { ListRow } from '@shared/ui/list-row'
import { RowList } from '@shared/ui/row-list'
import { Section } from '@shared/ui/section'

const RAIL_SECTION_PROPS = { variant: 'rail', className: 'bg-sidebar' } as const

export type TripSidebarProps = PropsWithChildren<{
    eyebrow: string | null
    periodNote: string | null
    sidebarNote: string | null
    completedCount: number
    totalCount: number
    destinations?: readonly TripDestinationView[]
    flights: readonly TripFlight[]
    lodgings: readonly TripLodging[]
    sidebarLinks: readonly TripSidebarLink[]
    disclaimer: string | null
    verifiedOn: string | null
}>

export const TripSidebar: FC<TripSidebarProps> = ({
    eyebrow,
    periodNote,
    sidebarNote,
    completedCount,
    totalCount,
    destinations = [],
    flights,
    lodgings,
    sidebarLinks,
    disclaimer,
    verifiedOn,
    children,
}) => {
    const locale = useLocale()
    const t = useTranslations('tripViewer')
    const tCommon = useTranslations('common')

    return (
        <aside className='flex min-w-0 flex-col bg-sidebar'>
            {children}
            {flights.length > 0 && (
                <Section {...RAIL_SECTION_PROPS} title={t('sidebarConfirmedFlights')}>
                    <ul>
                        {flights.map((flight) => (
                            <FlightItem key={flight.id} flight={flight} />
                        ))}
                    </ul>
                </Section>
            )}
            {lodgings.length > 0 && (
                <Section {...RAIL_SECTION_PROPS} title={t('sidebarDepartures')}>
                    <ul>
                        {lodgings.map(({ id, name, nameLocal, accessNote, url }) => (
                            <li
                                key={id}
                                className='flex flex-col gap-1 border-b border-border px-3.5 py-3 text-xs wrap-anywhere text-muted-foreground last:border-b-0'>
                                <strong className='text-sm leading-snug font-medium text-foreground'>{name}</strong>
                                {nameLocal && <span>{nameLocal}</span>}
                                {accessNote && <span>{accessNote}</span>}
                                {url && (
                                    <span className='mt-1'>
                                        <ViewerLink href={url} fallback={url}>
                                            {t('sidebarLodgingMap')}
                                        </ViewerLink>
                                    </span>
                                )}
                            </li>
                        ))}
                    </ul>
                </Section>
            )}
            {destinations.length > 0 && (
                <Section {...RAIL_SECTION_PROPS} title={t('sidebarDestinations')}>
                    <ol className='flex flex-col gap-1.5 px-3.5 py-3 text-xs'>
                        {destinations.map(({ countryCode, city }, index) => (
                            <li key={`${index}-${countryCode}`} className='flex items-baseline gap-2'>
                                <span className='font-mono text-2xs tracking-widest text-muted-foreground'>{countryCode}</span>
                                <span className='min-w-0 wrap-anywhere'>{city ?? countryName(countryCode, locale)}</span>
                            </li>
                        ))}
                    </ol>
                </Section>
            )}
            {sidebarLinks.length > 0 && (
                <Section {...RAIL_SECTION_PROPS} title={t('sidebarLinks')}>
                    <RowList hasClosingLine={false} listClassName='bg-sidebar'>
                        {sidebarLinks.map(({ id, label, url, description }) => {
                            const isLink = isSafeLinkUrl(url)

                            return (
                                <ListRow
                                    key={id}
                                    href={isLink ? url : undefined}
                                    isExternal
                                    isWrapped
                                    title={
                                        <>
                                            {label}
                                            {isLink && <span className='sr-only'> {tCommon('newTab')}</span>}
                                        </>
                                    }
                                    description={description}
                                    trailing={isLink && <ExternalLinkIcon aria-hidden='true' className='size-3.5' />}
                                />
                            )
                        })}
                    </RowList>
                </Section>
            )}
            <div className='flex flex-1 flex-col gap-2 px-3.5 py-3 text-2xs leading-relaxed wrap-anywhere text-muted-foreground'>
                {eyebrow && <p className='tracking-wide'>{eyebrow}</p>}
                <CompletionProgress
                    label={t('sidebarProgressAria')}
                    text={t('sidebarCompleted', { ratio: `${completedCount} / ${totalCount}` })}
                    completedCount={completedCount}
                    totalCount={totalCount}
                />
                {periodNote && <p>{periodNote}</p>}
                {sidebarNote && <p>{sidebarNote}</p>}
                {disclaimer && <p>{disclaimer}</p>}
                {verifiedOn && <p>{t('sidebarVerifiedOn', { date: formatDateOnly(verifiedOn) })}</p>}
            </div>
        </aside>
    )
}

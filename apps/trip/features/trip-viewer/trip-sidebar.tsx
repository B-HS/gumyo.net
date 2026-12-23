'use client'

import { ExternalLinkIcon, PlaneIcon } from 'lucide-react'
import { useLocale, useTranslations } from 'next-intl'
import type { FC, PropsWithChildren } from 'react'
import type { TripDestinationView, TripFlight, TripLodging, TripSidebarLink } from '@/entities/trip/trip.type'
import { formatRatio, formatVerifiedOn, toPercent } from '@/features/trip-viewer/trip-viewer-format'
import { ViewerSection } from '@/features/trip-viewer/viewer-section'
import { countryName } from '@/shared/constant/countries'
import { AnimatedProgress } from '@/shared/ui/motion/animated-progress'

type TripSidebarProps = PropsWithChildren<{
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

    return (
        <aside className='flex min-w-0 flex-col gap-px bg-seam'>
            {children}
            {flights.length > 0 && (
                <ViewerSection title={t('sidebarConfirmedFlights')}>
                    {flights.map((flight) => (
                        <div key={flight.id} className='flex flex-col gap-2 bg-card p-3'>
                            <p className='flex justify-between gap-2 text-2xs text-muted-foreground'>
                                <span>{flight.label}</span>
                                {flight.flightNumber && <span className='font-mono'>{flight.flightNumber}</span>}
                            </p>
                            <div className='grid grid-cols-[1fr_auto_1fr] items-center gap-2'>
                                <p>
                                    <strong className='block font-mono text-base leading-tight font-medium tabular-nums'>
                                        {flight.departCode} {flight.departTime}
                                    </strong>
                                    <span className='text-2xs text-muted-foreground'>{flight.departTerminal}</span>
                                </p>
                                <PlaneIcon aria-hidden className='size-4 text-muted-foreground' />
                                <p className='text-end'>
                                    <strong className='block font-mono text-base leading-tight font-medium tabular-nums'>
                                        {flight.arriveCode} {flight.arriveTime}
                                    </strong>
                                    <span className='text-2xs text-muted-foreground'>{flight.arriveTerminal}</span>
                                </p>
                            </div>
                            {flight.note && <p className='text-2xs break-keep text-muted-foreground'>{flight.note}</p>}
                        </div>
                    ))}
                </ViewerSection>
            )}
            {lodgings.length > 0 && (
                <ViewerSection title={t('sidebarDepartures')}>
                    {lodgings.map((lodging) => (
                        <div key={lodging.id} className='flex flex-col gap-1 bg-card p-3'>
                            <strong className='text-sm leading-snug font-medium break-keep'>{lodging.name}</strong>
                            {lodging.nameLocal && <span className='text-xs text-muted-foreground'>{lodging.nameLocal}</span>}
                            {lodging.accessNote && <span className='text-xs break-keep text-muted-foreground'>{lodging.accessNote}</span>}
                            {lodging.url && (
                                <a
                                    className='mt-1 inline-flex w-fit items-center gap-1 text-xs font-medium underline'
                                    href={lodging.url}
                                    target='_blank'
                                    rel='noopener noreferrer'>
                                    {t('sidebarLodgingMap')}
                                    <ExternalLinkIcon aria-hidden className='size-3' />
                                </a>
                            )}
                        </div>
                    ))}
                </ViewerSection>
            )}
            {destinations.length > 0 && (
                <ViewerSection title={t('sidebarDestinations')}>
                    <ol className='flex flex-col gap-1.5 bg-card p-3 text-xs'>
                        {destinations.map((destination, index) => (
                            <li key={`${index}-${destination.countryCode}`} className='flex items-baseline gap-2'>
                                <span className='font-mono text-2xs tracking-widest text-muted-foreground'>{destination.countryCode}</span>
                                <span className='truncate'>{destination.city ?? countryName(destination.countryCode, locale)}</span>
                            </li>
                        ))}
                    </ol>
                </ViewerSection>
            )}
            {sidebarLinks.length > 0 && (
                <ViewerSection title={t('sidebarLinks')}>
                    {sidebarLinks.map((link) => (
                        <a
                            key={link.id}
                            className='flex items-center justify-between gap-3 bg-card px-3 py-2.5 text-xs outline-none hover:bg-muted focus-visible:bg-muted'
                            href={link.url}
                            target='_blank'
                            rel='noopener noreferrer'>
                            <span className='flex min-w-0 flex-col gap-0.5'>
                                <span className='font-medium break-keep'>{link.label}</span>
                                {link.description && <span className='text-2xs text-muted-foreground'>{link.description}</span>}
                            </span>
                            <ExternalLinkIcon aria-hidden className='size-3.5 shrink-0 text-muted-foreground' />
                        </a>
                    ))}
                </ViewerSection>
            )}
            <div className='flex flex-1 flex-col gap-2 bg-card p-3 text-2xs break-keep text-muted-foreground'>
                {eyebrow && <p className='tracking-wide'>{eyebrow}</p>}
                <span aria-live='polite' className='font-mono tabular-nums'>
                    {t('sidebarCompleted', { ratio: formatRatio(completedCount, totalCount) })}
                </span>
                <AnimatedProgress value={toPercent(completedCount, totalCount)} label={t('sidebarProgressAria')} />
                {periodNote && <p>{periodNote}</p>}
                {sidebarNote && <p>{sidebarNote}</p>}
                {disclaimer && <p>{disclaimer}</p>}
                {verifiedOn && <p>{t('sidebarVerifiedOn', { date: formatVerifiedOn(verifiedOn) })}</p>}
            </div>
        </aside>
    )
}

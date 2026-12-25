import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { PublicTrip } from '@entities/trip/trip/trip.type'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { ScheduleKindMarker } from '@features/trip/schedule-kind/schedule-kind-marker'
import { TripPrintDayIndex } from '@features/trip/trip-print/trip-print-day-index'
import { TripPrintSection } from '@features/trip/trip-print/trip-print-section'
import { formatDateOnly, formatDateOnlyRange } from '@shared/lib/date-only'
import { countryName } from '@shared/trip/constants/countries'
import { formatTripLength } from '@shared/trip/lib/trip-length'

export type TripPrintSummaryProps = { trip: PublicTrip; viewerState?: TripUserState }

export const TripPrintSummary: FC<TripPrintSummaryProps> = ({ trip, viewerState }) => {
    const t = useTranslations('tripPrint')
    const locale = useLocale()
    const scheduleCount = trip.days.reduce((total, day) => total + day.scheduleItems.length, 0)
    const checkedCount = viewerState?.scheduleCheckedIds.length ?? 0
    const period = formatDateOnlyRange(trip)
    const length = formatTripLength({ startDate: trip.startDate, endDate: trip.endDate, nights: trip.customNights, days: trip.customDays }, locale)

    return (
        <article className='trip-print-page' data-print-page='overview'>
            <div className='trip-print-page-inner flex flex-col gap-5'>
                <header>
                    <p className='font-mono text-[10px] tracking-[0.3em] text-foreground/50 uppercase'>{t('documentEyebrow')}</p>
                    {trip.eyebrow && <p className='mt-4 text-xs font-medium text-foreground/55'>{trip.eyebrow}</p>}
                    <h1 className='mt-1 max-w-[165mm] text-[clamp(2rem,7vw,3.75rem)] leading-[0.98] font-semibold tracking-[-0.045em] break-keep'>
                        {trip.title}
                    </h1>
                    <div className='flex flex-wrap gap-x-3 gap-y-1 text-sm'>
                        {trip.destinations.map((destination) => (
                            <span key={destination.id} className='inline-flex items-baseline gap-1.5'>
                                <span className='font-mono text-[10px] text-foreground/55 uppercase'>{destination.countryCode}</span>
                                <span className='break-keep'>{destination.city ?? countryName(destination.countryCode, locale)}</span>
                            </span>
                        ))}
                    </div>
                    <p className='max-w-[165mm] text-2xs leading-relaxed break-keep text-foreground/65' data-print-destination='canonical'>
                        {trip.destination}
                    </p>
                </header>

                <div className='grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1fr)_42mm]'>
                    <div className='flex flex-col gap-4'>
                        <div className='grid grid-cols-2 gap-px bg-foreground/15 sm:grid-cols-3'>
                            <div className='bg-card p-2.5'>
                                <span className='block font-mono text-3xs tracking-wider text-foreground/50 uppercase'>{t('dates')}</span>
                                <span className='mt-1 block text-sm font-medium tabular-nums'>{period}</span>
                            </div>
                            <div className='bg-card p-2.5'>
                                <span className='block font-mono text-3xs tracking-wider text-foreground/50 uppercase'>{t('length')}</span>
                                <span className='mt-1 block text-sm font-medium tabular-nums'>{length}</span>
                            </div>
                            <div className='col-span-2 bg-card p-2.5 sm:col-span-1'>
                                <span className='block font-mono text-3xs tracking-wider text-foreground/50 uppercase'>{t('departureAirport')}</span>
                                <span className='mt-1 block text-sm font-medium tabular-nums'>{trip.departureAirportCode ?? t('notAvailable')}</span>
                            </div>
                        </div>
                        <p className='font-mono text-[10px] tracking-wide text-foreground/55 tabular-nums'>
                            {t('travelSummary', {
                                flights: trip.flights.length,
                                lodgings: trip.lodgings.length,
                                schedule: scheduleCount,
                            })}
                        </p>
                        {(trip.periodNote || trip.sidebarNote || trip.disclaimer || trip.verifiedOn || trip.bufferPolicy) && (
                            <div className='flex flex-col gap-1.5 text-xs leading-relaxed'>
                                {trip.periodNote && <p>{trip.periodNote}</p>}
                                {trip.sidebarNote && <p className='whitespace-pre-line text-foreground/75'>{trip.sidebarNote}</p>}
                                {trip.bufferPolicy && (
                                    <p className='border-l-2 border-foreground/15 pl-2.5'>
                                        <span className='font-medium'>{t('bufferNote')}: </span>
                                        {trip.bufferPolicy}
                                    </p>
                                )}
                                {trip.disclaimer && <p className='text-foreground/60'>{trip.disclaimer}</p>}
                                {trip.verifiedOn && (
                                    <p className='font-mono text-[10px] text-foreground/55'>
                                        {t('verified', { date: formatDateOnly(trip.verifiedOn) })}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                    <TripPrintSection title={t('scheduleOverview')} eyebrow={t('summary')} className='sm:row-span-2'>
                        <div className='flex flex-col gap-2'>
                            {trip.scheduleKinds.map((kind) => (
                                <span key={kind.id} className='inline-flex items-start gap-2 text-2xs leading-snug'>
                                    <ScheduleKindMarker colorToken={kind.colorToken} className='mt-0.5' />
                                    <span>
                                        <strong className='font-medium'>{kind.label}</strong>
                                        <span className='ml-1 text-foreground/60'>{kind.legendLabel}</span>
                                        {kind.bufferLabel && <span className='block text-[10px] text-foreground/50'>{kind.bufferLabel}</span>}
                                    </span>
                                </span>
                            ))}
                        </div>
                        {viewerState && (
                            <p className='border-t border-foreground/15 pt-2 font-mono text-[10px] text-foreground/60 tabular-nums'>
                                {t('progress', { checked: checkedCount, total: scheduleCount })}
                            </p>
                        )}
                    </TripPrintSection>
                </div>

                {trip.days.length > 0 && (
                    <TripPrintSection title={t('dayIndex')} eyebrow={t('itinerary')}>
                        <TripPrintDayIndex days={trip.days} />
                    </TripPrintSection>
                )}

                <p className='mt-auto border-t border-foreground/15 pt-2 font-mono text-3xs tracking-[0.12em] text-foreground/45 uppercase'>
                    {t('paperNote')}
                </p>
            </div>
        </article>
    )
}

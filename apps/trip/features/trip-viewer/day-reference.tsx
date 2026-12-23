'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripDayDetail } from '@/entities/trip/trip.type'
import { ViewerSection } from '@/features/trip-viewer/viewer-section'

type DayReferenceProps = {
    day: Pick<TripDayDetail, 'facts' | 'routes'>
}

export const DayReference: FC<DayReferenceProps> = ({ day }) => {
    const t = useTranslations('tripViewer')
    const totalMinutes = day.routes.reduce((total, route) => total + route.minutes, 0)

    return (
        <>
            {day.facts.length > 0 && (
                <ViewerSection title={t('verifiedLabel')}>
                    <dl className='flex flex-col gap-px bg-seam'>
                        {day.facts.map((fact) => (
                            <div key={fact.id} className='grid grid-cols-[5rem_minmax(0,1fr)] gap-3 bg-card px-3 py-2.5 text-xs'>
                                <dt className='text-muted-foreground'>{fact.label}</dt>
                                <dd className='break-keep'>{fact.value}</dd>
                            </div>
                        ))}
                    </dl>
                </ViewerSection>
            )}
            {day.routes.length > 0 && (
                <ViewerSection title={t('travelTimeCalc')} note={t('minutesUnit', { minutes: totalMinutes })}>
                    <ul className='flex flex-col gap-px bg-seam'>
                        {day.routes.map((route) => (
                            <li key={route.id} className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 bg-card px-3 py-2.5 text-xs'>
                                <strong className='font-medium break-keep'>
                                    {route.origin} → {route.destination}
                                </strong>
                                <span className='font-mono whitespace-nowrap tabular-nums'>{t('minutesUnit', { minutes: route.minutes })}</span>
                                {route.pathText && <p className='col-span-2 break-keep'>{route.pathText}</p>}
                                {route.formula && <p className='col-span-2 text-2xs break-keep text-muted-foreground'>{route.formula}</p>}
                            </li>
                        ))}
                    </ul>
                </ViewerSection>
            )}
        </>
    )
}

'use client'

import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import type { TripDayDetail } from '@entities/trip/trip/trip.type'
import { FactList } from '@shared/ui/fact-list'
import { Section } from '@shared/ui/section'

export type DayReferenceProps = {
    day: Pick<TripDayDetail, 'facts' | 'routes'>
}

export const DayReference: FC<DayReferenceProps> = ({ day }) => {
    const t = useTranslations('tripViewer')
    const totalMinutes = day.routes.reduce((total, route) => total + route.minutes, 0)

    return (
        <>
            {day.facts.length > 0 && (
                <Section title={t('verifiedLabel')} variant='rail'>
                    <FactList variant='rail' items={day.facts} />
                </Section>
            )}
            {day.routes.length > 0 && (
                <Section
                    title={t('travelTimeCalc')}
                    variant='rail'
                    end={
                        <span className='flex items-center px-3.5 font-mono text-2xs text-muted-foreground tabular-nums'>
                            {t('minutesUnit', { minutes: totalMinutes })}
                        </span>
                    }>
                    <ul className='flex flex-col bg-sidebar'>
                        {day.routes.map((route) => (
                            <li
                                key={route.id}
                                className='grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1 border-b border-border px-3.5 py-2.5 text-xs last:border-b-0'>
                                <strong className='font-medium'>
                                    {route.origin} → {route.destination}
                                </strong>
                                <span className='font-mono whitespace-nowrap tabular-nums'>{t('minutesUnit', { minutes: route.minutes })}</span>
                                {route.pathText && <p className='col-span-2'>{route.pathText}</p>}
                                {route.formula && <p className='col-span-2 text-2xs text-muted-foreground'>{route.formula}</p>}
                            </li>
                        ))}
                    </ul>
                </Section>
            )}
        </>
    )
}

import { useLocale, useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { TripDayDetail, TripScheduleKind } from '@entities/trip/trip/trip.type'
import type { TripUserState } from '@entities/trip/user-state/user-state.type'
import { toScheduleKindMap } from '@features/trip/schedule-kind/schedule-kind.constant'
import { getPrintDensity } from '@features/trip/trip-print/print-density'
import { TripPrintInlineLink } from '@features/trip/trip-print/trip-print-inline-link'
import { TripPrintScheduleItem } from '@features/trip/trip-print/trip-print-schedule-item'
import { TripPrintSection } from '@features/trip/trip-print/trip-print-section'
import { formatDateWithWeekday, formatDayNumber } from '@shared/trip/lib/format-trip-date'

export type TripPrintDayProps = {
    day: TripDayDetail
    index: number
    dayCount: number
    scheduleKinds: readonly TripScheduleKind[]
    viewerState?: TripUserState
}

export const TripPrintDay: FC<TripPrintDayProps> = ({ day, index, dayCount, scheduleKinds, viewerState }) => {
    const t = useTranslations('tripPrint')
    const locale = useLocale()
    const kinds = toScheduleKindMap(scheduleKinds)
    const checkedIds = new Set(viewerState?.scheduleCheckedIds)
    const memo = viewerState?.memos[day.id]
    const density = getPrintDensity(day)

    return (
        <article
            className={cn('trip-print-page trip-print-day', `trip-print-density-${density}`)}
            data-print-page='day'
            data-print-day={index + 1}
            data-print-density={density}>
            <div className='trip-print-page-inner flex flex-col gap-3'>
                <header className='flex items-start gap-3 border-b border-foreground/20 pb-2'>
                    <span className='font-mono text-3xl leading-none font-semibold tracking-[-0.06em] text-foreground/35 tabular-nums'>
                        {formatDayNumber(index)}
                    </span>
                    <div className='min-w-0 flex-1'>
                        <div className='flex flex-wrap items-baseline gap-x-2 gap-y-1'>
                            <h1 className='text-xl leading-tight font-semibold tracking-tight break-keep'>{day.title}</h1>
                            <span className='font-mono text-[10px] text-foreground/55 tabular-nums'>{day.shortLabel}</span>
                            <time dateTime={day.date} className='font-mono text-[10px] text-foreground/55 tabular-nums'>
                                {formatDateWithWeekday(day.date, locale)}
                            </time>
                        </div>
                        {day.subtitle && <p className='mt-0.5 text-xs leading-snug break-keep text-foreground/65'>{day.subtitle}</p>}
                    </div>
                    <span className='shrink-0 font-mono text-3xs tracking-wider text-foreground/45 uppercase'>
                        {t('dayOf', { current: index + 1, total: dayCount })}
                    </span>
                </header>
                {day.overview && <p className='trip-print-card text-xs leading-relaxed break-keep'>{day.overview}</p>}
                {day.facts.length > 0 && (
                    <div className='trip-print-facts overflow-hidden'>
                        {day.facts.map((fact) => (
                            <div key={fact.id} className='grid grid-cols-[34mm_minmax(0,1fr)] gap-px bg-foreground/15 text-[10px]'>
                                <div className='bg-muted px-2 py-1.5 text-foreground/65'>{fact.label}</div>
                                <div className='bg-card px-2 py-1.5 break-keep'>{fact.value}</div>
                            </div>
                        ))}
                    </div>
                )}
                {(day.planHeadline || day.planNote) && (
                    <div className='trip-print-card text-xs leading-relaxed break-keep'>
                        {day.planHeadline && <strong className='font-medium'>{day.planHeadline}</strong>}
                        {day.planHeadline && day.planNote && ' '}
                        {day.planNote}
                    </div>
                )}
                {day.routes.length > 0 && (
                    <TripPrintSection title={t('travelTime')}>
                        <div className='grid gap-px sm:grid-cols-2'>
                            {day.routes.map((route) => (
                                <div key={route.id} className='trip-print-card flex flex-col gap-1 border border-foreground/15'>
                                    <div className='flex items-baseline justify-between gap-2'>
                                        <strong className='text-2xs font-medium break-keep'>
                                            {route.origin} → {route.destination}
                                        </strong>
                                        <span className='shrink-0 font-mono text-[10px] tabular-nums'>
                                            {t('minutes', { minutes: route.minutes })}
                                        </span>
                                    </div>
                                    {route.pathText && <p className='text-[10px] leading-relaxed break-keep'>{route.pathText}</p>}
                                    {route.formula && (
                                        <p className='font-mono text-3xs leading-relaxed break-keep text-foreground/55'>{route.formula}</p>
                                    )}
                                </div>
                            ))}
                        </div>
                    </TripPrintSection>
                )}
                {day.scheduleItems.length > 0 ? (
                    <ol className='trip-print-schedule flex flex-col gap-px'>
                        {day.scheduleItems.map((item) => (
                            <TripPrintScheduleItem
                                key={item.id}
                                item={item}
                                kind={kinds.get(item.kindId)}

                                isChecked={checkedIds.has(item.id)}
                            />
                        ))}
                    </ol>
                ) : (
                    <p className='trip-print-card text-xs text-foreground/60'>{t('emptyDay')}</p>
                )}
                {(day.closingHeadline || day.closingNote) && (
                    <div className='trip-print-card text-xs leading-relaxed break-keep'>
                        {day.closingHeadline && <strong className='font-medium'>{day.closingHeadline}</strong>}
                        {day.closingHeadline && day.closingNote && ' '}
                        {day.closingNote}
                    </div>
                )}
                {day.notes.length > 0 && (
                    <ul className='trip-print-card flex list-disc flex-col gap-1 pl-7 text-[10px] leading-relaxed'>
                        {day.notes.map((note) => (
                            <li key={note.id} className='break-keep'>
                                {note.leading}
                                {note.leading && note.linkUrl && ' '}
                                {note.linkUrl && <TripPrintInlineLink url={note.linkUrl} label={note.linkLabel} />}
                                {note.linkUrl && note.trailing && ' '}
                                {note.trailing}
                            </li>
                        ))}
                    </ul>
                )}
                {memo && (
                    <div className='trip-print-card border-l-2 border-foreground/20 text-[10px] leading-relaxed break-keep'>
                        <strong className='block text-3xs tracking-wider text-foreground/55 uppercase'>{t('privateMemo')}</strong>
                        <p className='mt-1 whitespace-pre-line'>{memo}</p>
                    </div>
                )}
            </div>
        </article>
    )
}

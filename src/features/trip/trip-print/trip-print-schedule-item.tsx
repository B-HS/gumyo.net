import { useTranslations } from 'next-intl'
import type { FC } from 'react'
import { cn } from '@sharpening/core/lib/cn'
import type { TripScheduleItem, TripScheduleKind } from '@entities/trip/trip/trip.type'
import { ScheduleKindMarker } from '@features/trip/schedule-kind/schedule-kind-marker'
import { TripPrintUrl } from '@features/trip/trip-print/trip-print-url'
import { buildMapUrl } from '@shared/trip/constants/trip'

export type TripPrintScheduleItemProps = { item: TripScheduleItem; kind?: TripScheduleKind; isChecked: boolean }

export const TripPrintScheduleItem: FC<TripPrintScheduleItemProps> = ({ item, kind, isChecked }) => {
    const t = useTranslations('tripPrint')
    const mapUrl = item.mapQuery ? buildMapUrl(item.mapQuery) : null

    return (
        <li
            className={cn('trip-print-schedule-row grid grid-cols-[23mm_minmax(0,1fr)] gap-px', isChecked && 'trip-print-completed')}
            data-complete={isChecked}>
            <div className='trip-print-card flex flex-col gap-1 pr-0!'>
                <time className='font-mono text-2xs font-medium wrap-anywhere tabular-nums'>{item.timeLabel}</time>
                {kind && (
                    <span className='inline-flex items-center gap-1 text-3xs font-medium'>
                        <ScheduleKindMarker colorToken={kind.colorToken} />
                        {kind.label}
                    </span>
                )}
            </div>
            <div className='trip-print-card min-w-0'>
                <div className='flex items-start justify-between gap-2'>
                    <strong className='text-xs leading-snug font-medium break-keep'>{item.title}</strong>
                    {isChecked && <span className='shrink-0 font-mono text-3xs text-foreground/55'>{t('done')}</span>}
                </div>
                {item.note && <p className='mt-1 text-[10px] leading-relaxed break-keep text-foreground/65'>{item.note}</p>}
                {(item.bufferNote || kind?.bufferLabel) && <p className='mt-1 text-3xs text-foreground/55'>{item.bufferNote ?? kind?.bufferLabel}</p>}
                {mapUrl && (
                    <p className='mt-1 text-3xs text-foreground/55'>
                        {t('map')}: <TripPrintUrl url={mapUrl} />
                    </p>
                )}
            </div>
        </li>
    )
}

import type { FC } from 'react'
import type { TripDayDetail, TripInfoBlock } from '@entities/trip/trip/trip.type'
import { TripPrintDayTable } from '@features/trip/trip-print/trip-print-day-table'
import { TripPrintInlineLink } from '@features/trip/trip-print/trip-print-inline-link'

export type TripPrintInfoBlockProps = { block: TripInfoBlock; days: readonly TripDayDetail[] }

const TEXT_CLASS = 'text-[10px] leading-relaxed break-keep'

export const TripPrintInfoBlock: FC<TripPrintInfoBlockProps> = ({ block, days }) => {
    const { kind, emphasis, text, linkUrl, linkLabel } = block
    const link = linkUrl && <TripPrintInlineLink url={linkUrl} label={linkLabel} />

    if (kind === 'day_table')
        return (
            <div className='flex flex-col gap-2'>
                <TripPrintDayTable days={days} />
                {link && <p className={TEXT_CLASS}>{link}</p>}
            </div>
        )

    if (kind === 'heading')
        return (
            <div className='flex flex-col gap-1'>
                <h3 className='text-xs font-semibold tracking-tight break-keep'>{text ?? emphasis}</h3>
                {link && <p className={TEXT_CLASS}>{link}</p>}
            </div>
        )

    const content = (
        <>
            {emphasis && <strong className='font-medium'>{emphasis} </strong>}
            {text}
            {link && (emphasis || text) && ' '}
            {link}
        </>
    )

    return kind === 'bullet' ? <li className='break-keep'>{content}</li> : <p className={TEXT_CLASS}>{content}</p>
}

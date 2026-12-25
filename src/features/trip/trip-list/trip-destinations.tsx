import { useLocale } from 'next-intl'
import { type FC, Fragment } from 'react'
import type { TripSummary } from '@entities/trip/trip/trip.type'
import { countryName } from '@shared/trip/constants/countries'

export type TripDestinationsProps = Pick<TripSummary, 'destination' | 'destinations'>

const VISIBLE_COUNT = 3

export const TripDestinations: FC<TripDestinationsProps> = ({ destination, destinations }) => {
    const locale = useLocale()
    const visible = destinations.slice(0, VISIBLE_COUNT)
    const hiddenCount = destinations.length - visible.length

    if (visible.length === 0) return destination

    return (
        <>
            {visible.map(({ countryCode, city }, index) => (
                <Fragment key={`${index}-${countryCode}`}>
                    {index > 0 ? ' · ' : null}
                    <span className='font-mono'>{countryCode}</span> {city ?? countryName(countryCode, locale)}
                </Fragment>
            ))}
            {hiddenCount > 0 ? <span className='font-mono tabular-nums'>{` +${hiddenCount}`}</span> : null}
        </>
    )
}

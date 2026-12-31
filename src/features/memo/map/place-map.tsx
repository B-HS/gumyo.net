'use client'

import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { findPosition, getPlaceId, locateOnMap, writePosition } from '@entities/memo/database/map'
import type { MapPlace } from '@features/memo/map/map-place'
import { MapCanvas } from '@features/memo/map/map-canvas'
import { MapNotice } from '@features/memo/map/map-notice'
import { MapPin } from '@features/memo/map/map-pin'
import { PlaceLink } from '@features/memo/map/place-link'
import { useFoundPlaces } from '@features/memo/map/use-found-places'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'

const DEFAULT_HEIGHT = 280

/** One place on a map with its name, between the lines of a memo. */
export const PlaceMap: FC<{ place: MapPlace; children?: ReactNode }> = ({ place: { spot, name, zoom, height }, children }) => {
    const t = useTranslations('memo.map')
    const { ref, hasBeenSeen } = useHasBeenSeen()
    const placeId = getPlaceId(spot)
    const { places, lostIds, isWaiting } = useFoundPlaces([placeId], { isWanted: hasBeenSeen })
    const position = findPosition(spot, places)

    const renderMap = () => {
        if (placeId !== null && lostIds.has(placeId)) return <MapNotice className='flex-1'>{t('lost')}</MapNotice>
        if (isWaiting) return <MapNotice className='flex-1' />
        return (
            <MapCanvas
                key={placeId ?? (position === null ? '' : writePosition(position))}
                label={name || (position === null ? t('property') : writePosition(position))}
                positions={position === null ? [] : [position]}
                zoom={zoom}
                className='flex-1'
                renderPins={(view) => (position === null ? null : <MapPin {...locateOnMap(position, view)} />)}
            />
        )
    }

    return (
        <figure ref={ref} data-slot='place-map' className='flex w-full flex-col border border-border bg-card'>
            <div className='flex' style={{ height: height ?? DEFAULT_HEIGHT }}>
                {renderMap()}
            </div>
            <figcaption className='flex h-7 items-stretch justify-between border-t border-border'>
                <PlaceLink name={name} spot={spot} />
                {children}
            </figcaption>
        </figure>
    )
}

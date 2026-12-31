'use client'

import type { FC, ReactNode } from 'react'
import { locateOnMap, writePosition } from '@entities/memo/database/map'
import type { MapPlace } from '@features/memo/map/map-place'
import { MapCanvas } from '@features/memo/map/map-canvas'
import { MapPin } from '@features/memo/map/map-pin'
import { PlaceLink } from '@features/memo/map/place-link'

const DEFAULT_HEIGHT = 280

/** One place on a map with its name, between the lines of a memo. */
export const PlaceMap: FC<{ place: MapPlace; children?: ReactNode }> = ({ place: { position, name, zoom, height }, children }) => {
    const label = name || writePosition(position)

    return (
        <figure data-slot='place-map' className='flex w-full flex-col border border-border bg-card'>
            <div className='flex' style={{ height: height ?? DEFAULT_HEIGHT }}>
                <MapCanvas
                    key={writePosition(position)}
                    label={label}
                    positions={[position]}
                    zoom={zoom}
                    className='flex-1'
                    renderPins={(view) => <MapPin {...locateOnMap(position, view)} />}
                />
            </div>
            <figcaption className='flex h-7 items-stretch justify-between border-t border-border'>
                <PlaceLink name={name} position={position} />
                {children}
            </figcaption>
        </figure>
    )
}

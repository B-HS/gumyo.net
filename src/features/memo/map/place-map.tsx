'use client'

import { ExternalLink } from 'lucide-react'
import { useTranslations } from 'next-intl'
import type { FC, ReactNode } from 'react'
import { locateOnMap, writePosition } from '@entities/memo/database/map'
import type { MapPlace } from '@features/memo/map/map-place'
import { MapCanvas } from '@features/memo/map/map-canvas'
import { MapPin } from '@features/memo/map/map-pin'
import { createMapHref } from '@shared/memo/constants/map'

const DEFAULT_HEIGHT = 280

/** One place on a map with its name, between the lines of a memo. */
export const PlaceMap: FC<{ place: MapPlace; children?: ReactNode }> = ({ place: { position, name, zoom, height }, children }) => {
    const t = useTranslations('memo.map')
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
            <figcaption className='flex h-7 items-stretch justify-between border-t border-border text-2xs text-muted-foreground'>
                <a
                    href={createMapHref(position.latitude, position.longitude)}
                    target='_blank'
                    rel='noopener noreferrer'
                    aria-label={t('openNamed', { name: label })}
                    className='flex min-w-0 items-center gap-1.5 px-3 hover:text-foreground focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-ring'>
                    <span className='truncate'>{label}</span>
                    <ExternalLink aria-hidden='true' className='size-3 shrink-0' />
                </a>
                {children}
            </figcaption>
        </figure>
    )
}

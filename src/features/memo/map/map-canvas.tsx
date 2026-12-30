'use client'

import { Maximize, Minus, Plus } from 'lucide-react'
import { useTranslations } from 'next-intl'
import Image from 'next/image'
import { type FC, type ReactNode, useLayoutEffect, useState } from 'react'
import { Button } from '@sharpening/core/components/button'
import { cn } from '@sharpening/core/lib/cn'
import { fitMap, listTiles, type MapView, MAX_ZOOM, MIN_ZOOM, type Position, TILE_PX, zoomMap } from '@entities/memo/database/map'
import { useMapMoves } from '@features/memo/map/use-map-moves'
import { useHasBeenSeen } from '@shared/hooks/use-has-been-seen'
import { MAP_TILE_ORIGIN } from '@shared/constants/remote-image-hosts'
import { MAP_COPYRIGHT_HREF } from '@shared/memo/constants/map'

type MapCanvasProps = {
    label: string
    /** What the map shows until the user moves it. */
    positions: readonly Position[]
    /** How close the map is. Without it all of the positions are to be seen. */
    zoom?: number | null
    isWheelFree?: boolean
    className?: string
    onPress?: (position: Position) => void
    /** What stands on the map. Its middle is where `view` has its center. */
    renderPins: (view: MapView, onViewChange: (view: MapView) => void) => ReactNode
}

const FALLBACK_SIZE = { width: 640, height: 400 }

/** A map that can be moved. The pictures come from OpenStreetMap, and only once the map is on the screen. */
export const MapCanvas: FC<MapCanvasProps> = ({ label, positions, zoom = null, isWheelFree = false, className, onPress, renderPins }) => {
    const [size, setSize] = useState(FALLBACK_SIZE)
    const [moved, setMoved] = useState<MapView | null>(null)

    const t = useTranslations('memo.map')
    const { ref: seenRef, hasBeenSeen } = useHasBeenSeen()
    const fitted = fitMap(positions, size)
    const view = moved ?? (zoom === null ? fitted : { ...fitted, zoom: Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(zoom))) })
    /** The map stays as it is, although it would fit the new place in another way. */
    const handlePress = (position: Position) => {
        setMoved(view)
        onPress?.(position)
    }

    const { mapRef, handlers } = useMapMoves({ view, isWheelFree, onMove: setMoved, onPress: onPress === undefined ? undefined : handlePress })

    useLayoutEffect(() => {
        const map = mapRef.current
        if (map === null || typeof ResizeObserver === 'undefined') return
        const measure = () => {
            if (map.clientWidth > 0) setSize({ width: map.clientWidth, height: map.clientHeight })
        }
        const observer = new ResizeObserver(measure)
        observer.observe(map)
        return () => observer.disconnect()
    }, [mapRef])

    return (
        <div ref={seenRef} data-slot='map' className={cn('relative isolate flex min-h-0 min-w-0 overflow-hidden bg-muted/40', className)}>
            <div
                ref={mapRef}
                role='application'
                aria-label={label}
                aria-roledescription={t('role')}
                tabIndex={0}
                {...handlers}
                className={cn(
                    'relative flex-1 touch-none overflow-hidden outline-none select-none focus-visible:ring-1 focus-visible:ring-ring focus-visible:ring-inset',
                    onPress === undefined ? 'cursor-grab active:cursor-grabbing' : 'cursor-crosshair',
                )}>
                <div className='absolute top-1/2 left-1/2 size-0'>
                    <div aria-hidden='true' className='pointer-events-none grayscale dark:invert'>
                        {hasBeenSeen
                            ? listTiles(view, size).map(({ key, x, y, zoom, left, top }) => (
                                  <Image
                                      key={key}
                                      src={`${MAP_TILE_ORIGIN}/${zoom}/${x}/${y}.png`}
                                      alt=''
                                      width={TILE_PX}
                                      height={TILE_PX}
                                      unoptimized
                                      draggable={false}
                                      className='absolute size-64 max-w-none'
                                      style={{ left, top }}
                                  />
                              ))
                            : null}
                    </div>
                    {renderPins(view, setMoved)}
                </div>
            </div>
            <div className='absolute end-2 top-2 flex flex-col border border-border bg-card'>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label={t('closer')}
                    disabled={view.zoom >= MAX_ZOOM}
                    onClick={() => setMoved(zoomMap(view, 1))}>
                    <Plus aria-hidden='true' />
                </Button>
                <Button
                    type='button'
                    variant='ghost'
                    size='icon'
                    aria-label={t('farther')}
                    disabled={view.zoom <= MIN_ZOOM}
                    onClick={() => setMoved(zoomMap(view, -1))}>
                    <Minus aria-hidden='true' />
                </Button>
                <Button type='button' variant='ghost' size='icon' aria-label={t('fit')} disabled={moved === null} onClick={() => setMoved(null)}>
                    <Maximize aria-hidden='true' />
                </Button>
            </div>
            <a
                href={MAP_COPYRIGHT_HREF}
                target='_blank'
                rel='noopener noreferrer'
                className='absolute end-0 bottom-0 bg-card px-1.5 py-1 text-2xs leading-none text-muted-foreground hover:text-foreground focus-visible:outline-1 focus-visible:outline-ring'>
                © OpenStreetMap
            </a>
        </div>
    )
}

'use client'

import { useTheme } from 'next-themes'
import { type FC, type PointerEvent, useEffect, useEffectEvent, useRef } from 'react'
import { getMapRect, type MapView, type Size } from '@entities/memo/database/map'
import type { AppleMap, AppleMaps } from '@entities/memo/maps/apple-maps.type'

type AppleMapLayerProps = { maps: AppleMaps; view: MapView; size: Size }

/** The picture of a map. It follows `view` and takes no moves itself. The mark of Apple and the link to its terms are part of it and stay in sight. */
export const AppleMapLayer: FC<AppleMapLayerProps> = ({ maps, view, size }) => {
    const layerRef = useRef<HTMLDivElement>(null)
    const mapRef = useRef<AppleMap | null>(null)

    const { resolvedTheme } = useTheme()
    const colorScheme = resolvedTheme === 'light' ? 'light' : 'dark'
    const { center, zoom } = view
    const { latitude, longitude } = center
    const { width, height } = size

    const open = useEffectEvent((layer: HTMLDivElement) => {
        const map = new maps.Map(layer, {
            visibleMapRect: getMapRect(view, size),
            colorScheme,
            mapType: 'mutedStandard',
            isRotationEnabled: false,
            isScrollEnabled: false,
            isZoomEnabled: false,
            showsCompass: 'hidden',
            showsMapTypeControl: false,
            showsScale: 'hidden',
            showsUserLocationControl: false,
            showsZoomControl: false,
        })
        mapRef.current = map
        return map
    })

    /** A press on a link of Apple opens it and does not take hold of the map. */
    const handlePointerDown = (event: PointerEvent) => {
        if (event.target instanceof Element && event.target.closest('a') !== null) event.stopPropagation()
    }

    useEffect(() => {
        if (layerRef.current === null) return
        const map = open(layerRef.current)
        return () => {
            mapRef.current = null
            map.destroy()
        }
    }, [maps])

    useEffect(() => {
        if (mapRef.current !== null) mapRef.current.visibleMapRect = getMapRect({ center: { latitude, longitude }, zoom }, { width, height })
    }, [latitude, longitude, zoom, width, height])

    useEffect(() => {
        if (mapRef.current !== null) mapRef.current.colorScheme = colorScheme
    }, [colorScheme])

    return (
        <div
            ref={layerRef}
            data-slot='apple-map'
            onPointerDown={handlePointerDown}
            className='pointer-events-none absolute inset-0 [&_a]:pointer-events-auto'
        />
    )
}

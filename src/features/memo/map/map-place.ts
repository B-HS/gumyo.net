import type { Spot } from '@entities/memo/database/map'

export type MapPlace = { spot: Spot; name: string; zoom: number | null; height: number | null }

const HEIGHTS = { min: 120, max: 1200 } as const
const MAX_LATITUDE = 90
const MAX_LONGITUDE = 180

const readNumber = (value: unknown) => (typeof value === 'number' && Number.isFinite(value) ? value : null)

const readSpot = ({ placeId, ...attributes }: Readonly<Record<string, unknown>>): Spot | null => {
    if (typeof placeId === 'string' && placeId !== '') return { placeId }
    const latitude = readNumber(attributes.latitude)
    const longitude = readNumber(attributes.longitude)
    if (latitude === null || longitude === null || Math.abs(latitude) > MAX_LATITUDE || Math.abs(longitude) > MAX_LONGITUDE) return null
    return { latitude, longitude }
}

/** The place of a map block. `null` as long as nobody has chosen one. */
export const readMapPlace = (attributes: Readonly<Record<string, unknown>>): MapPlace | null => {
    const spot = readSpot(attributes)
    if (spot === null) return null
    const height = readNumber(attributes.height)
    return {
        spot,
        name: typeof attributes.name === 'string' ? attributes.name : '',
        zoom: readNumber(attributes.zoom),
        height: height === null ? null : Math.min(HEIGHTS.max, Math.max(HEIGHTS.min, height)),
    }
}

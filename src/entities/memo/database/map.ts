import type { MemoProperty, MemoSource, MemoView } from '@entities/memo/database/database.schema'
import { listProperties } from '@entities/memo/database/database-parts'
import type { MemoPlace } from '@entities/memo/database/value.schema'
import type { MemoPage } from '@entities/memo/page/page.schema'

export type Position = Pick<MemoPlace, 'latitude' | 'longitude'>
export type MapView = { center: Position; zoom: number }
type Size = { width: number; height: number }
type Point = { x: number; y: number }

export const TILE_PX = 256
export const MIN_ZOOM = 1
export const MAX_ZOOM = 18
/** Where a map begins that has nothing to show. */
export const WHOLE_WORLD: MapView = { center: { latitude: 20, longitude: 0 }, zoom: MIN_ZOOM }

/** How far a map goes in for a single place. */
const CLOSE_ZOOM = 14
const HALF_TURN = 180
const FULL_TURN = 360
const MAX_LATITUDE = 85.0511
const PADDING_PX = 64

const limit = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

/** The square of the whole world is `TILE_PX` wide without any zoom, and twice as wide with each step. */
const getWorldPx = (zoom: number) => TILE_PX * 2 ** zoom

export const projectPosition = ({ latitude, longitude }: Position, zoom: number): Point => {
    const sine = Math.sin((limit(latitude, -MAX_LATITUDE, MAX_LATITUDE) * Math.PI) / HALF_TURN)
    const world = getWorldPx(zoom)
    return { x: ((longitude + HALF_TURN) / FULL_TURN) * world, y: (0.5 - Math.log((1 + sine) / (1 - sine)) / (4 * Math.PI)) * world }
}

const turnLongitude = (longitude: number) => ((((longitude + HALF_TURN) % FULL_TURN) + FULL_TURN) % FULL_TURN) - HALF_TURN

export const readPoint = ({ x, y }: Point, zoom: number): Position => {
    const world = getWorldPx(zoom)
    const height = Math.PI * (1 - (2 * y) / world)
    return {
        latitude: limit((Math.atan(Math.sinh(height)) * HALF_TURN) / Math.PI, -MAX_LATITUDE, MAX_LATITUDE),
        longitude: turnLongitude((x / world) * FULL_TURN - HALF_TURN),
    }
}

/** Moves the center by pixels. */
export const moveMap = ({ center, zoom }: MapView, { x, y }: Point): MapView => {
    const from = projectPosition(center, zoom)
    return { center: readPoint({ x: from.x + x, y: limit(from.y + y, 0, getWorldPx(zoom)) }, zoom), zoom }
}

/** Goes in or out. What is under `anchor`, which is measured from the center, stays there. */
export const zoomMap = (view: MapView, steps: number, anchor: Point = { x: 0, y: 0 }): MapView => {
    const zoom = limit(view.zoom + steps, MIN_ZOOM, MAX_ZOOM)
    const kept = moveMap(view, anchor).center
    return moveMap({ center: kept, zoom }, { x: -anchor.x, y: -anchor.y })
}

/** The closest look at all of the places at once. */
export const fitMap = (positions: readonly Position[], { width, height }: Size): MapView => {
    if (positions.length === 0) return WHOLE_WORLD
    const points = positions.map((position) => projectPosition(position, 0))
    const [left, right] = [Math.min(...points.map(({ x }) => x)), Math.max(...points.map(({ x }) => x))]
    const [top, bottom] = [Math.min(...points.map(({ y }) => y)), Math.max(...points.map(({ y }) => y))]
    const room = Math.min(
        Math.max(width - 2 * PADDING_PX, TILE_PX / 2) / Math.max(right - left, Number.EPSILON),
        Math.max(height - 2 * PADDING_PX, TILE_PX / 2) / Math.max(bottom - top, Number.EPSILON),
    )
    return { center: readPoint({ x: (left + right) / 2, y: (top + bottom) / 2 }, 0), zoom: limit(Math.floor(Math.log2(room)), MIN_ZOOM, CLOSE_ZOOM) }
}

export type MapTile = { key: string; x: number; y: number; zoom: number; left: number; top: number }

/** The pictures that cover the map, with where they stand from its center. The world goes on to the left and to the right. */
export const listTiles = ({ center, zoom }: MapView, { width, height }: Size): readonly MapTile[] => {
    const middle = projectPosition(center, zoom)
    const count = 2 ** zoom
    const [firstX, lastX] = [Math.floor((middle.x - width / 2) / TILE_PX), Math.floor((middle.x + width / 2) / TILE_PX)]
    const [firstY, lastY] = [
        Math.max(0, Math.floor((middle.y - height / 2) / TILE_PX)),
        Math.min(count - 1, Math.floor((middle.y + height / 2) / TILE_PX)),
    ]
    return Array.from({ length: Math.max(0, lastY - firstY + 1) }, (_, row) =>
        Array.from({ length: lastX - firstX + 1 }, (_, column) => {
            const [x, y] = [firstX + column, firstY + row]
            return {
                key: `${zoom}/${x}/${y}`,
                x: ((x % count) + count) % count,
                y,
                zoom,
                left: x * TILE_PX - middle.x,
                top: y * TILE_PX - middle.y,
            }
        }),
    ).flat()
}

/** Where a place stands from the center, on the copy of the world that is the closest. */
export const locateOnMap = (position: Position, { center, zoom }: MapView): Point => {
    const [point, middle] = [projectPosition(position, zoom), projectPosition(center, zoom)]
    const world = getWorldPx(zoom)
    const x = point.x - middle.x
    return { x: x - Math.round(x / world) * world, y: point.y - middle.y }
}

export type PlacedRow = { page: MemoPage; place: MemoPlace }
export type MapPin = Point & { rows: readonly PlacedRow[] }

/** How much room the name beside a pin needs. */
const PIN_ROOM = { x: 128, y: 32 }

/** Pins that would lie over each other are one. */
export const gatherPins = (rows: readonly PlacedRow[], view: MapView): readonly MapPin[] =>
    rows.reduce<readonly MapPin[]>((pins, row) => {
        const { x, y } = locateOnMap(row.place, view)
        const near = pins.find((pin) => Math.abs(pin.x - x) < PIN_ROOM.x && Math.abs(pin.y - y) < PIN_ROOM.y)
        if (near === undefined) return [...pins, { x, y, rows: [row] }]
        return pins.map((pin) => (pin === near ? { ...pin, rows: [...pin.rows, row] } : pin))
    }, [])

export const listPlaceProperties = (source: MemoSource): readonly MemoProperty[] => listProperties(source).filter(({ type }) => type === 'place')

/** The places that a map shows. Without a word on it, those are of the first property with places. */
export const findPlaceProperty = (source: MemoSource, { config }: Pick<MemoView, 'config'>): MemoProperty | null => {
    const properties = listPlaceProperties(source)
    return properties.find(({ id }) => id === config.map?.propertyId) ?? properties[0] ?? null
}

/** The rows that can be on the map. */
export const listPlacedRows = (rows: readonly MemoPage[], property: MemoProperty): readonly PlacedRow[] =>
    rows.flatMap((page) => {
        const value = page.values[property.id]
        return value !== undefined && 'place' in value ? [{ page, place: value.place }] : []
    })

const NUMBER = String.raw`(-?\d{1,3}(?:\.\d+)?)`
/** How map services write a place into their addresses, the pin itself before the middle of the map. */
const POSITION_PATTERNS = [
    new RegExp(`!3d${NUMBER}!4d${NUMBER}`),
    new RegExp(`[?&#]mlat=${NUMBER}&mlon=${NUMBER}`),
    new RegExp(`[?&](?:q|query|ll|center|coordinate|destination)=(?:loc:)?${NUMBER}(?:,|%2C)\\s*${NUMBER}`, 'i'),
    new RegExp(`[?&]lat=${NUMBER}&(?:lng|lon)=${NUMBER}`),
    new RegExp(`/link/(?:map|to)/[^/?#]*,${NUMBER},${NUMBER}`),
    new RegExp(`@${NUMBER},${NUMBER}`),
    new RegExp(`#map=\\d+/${NUMBER}/${NUMBER}`),
    new RegExp(`^\\s*${NUMBER}\\s*[,\\s]\\s*${NUMBER}\\s*$`),
]

/** Reads a latitude and a longitude, or the address of a map with those in it. */
export const parsePosition = (text: string): Position | null => {
    const found = POSITION_PATTERNS.flatMap((pattern) => pattern.exec(text) ?? []).slice(1, 3)
    const [latitude = Number.NaN, longitude = Number.NaN] = found.map(Number)
    return Math.abs(latitude) <= HALF_TURN / 2 && Math.abs(longitude) <= HALF_TURN ? { latitude, longitude } : null
}

const POSITION_DECIMALS = 6

export const roundPosition = ({ latitude, longitude }: Position): Position => ({
    latitude: Number(latitude.toFixed(POSITION_DECIMALS)),
    longitude: Number(longitude.toFixed(POSITION_DECIMALS)),
})

export const writePosition = ({ latitude, longitude }: Position) => `${latitude}, ${longitude}`

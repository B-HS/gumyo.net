import { describe, expect, test } from 'bun:test'
import {
    findPlaceProperty,
    fitMap,
    gatherPins,
    listPlacedRows,
    listTiles,
    locateOnMap,
    MAX_ZOOM,
    MIN_ZOOM,
    moveMap,
    parsePosition,
    projectPosition,
    readPoint,
    WHOLE_WORLD,
    zoomMap,
} from '@entities/memo/database/map'
import type { MemoPlace } from '@entities/memo/database/value.schema'
import { createMemoPage } from '@tests/support/create-memo-page'
import { createMemoProperty, createMemoSource, createMemoView } from '@tests/support/create-memo-source'

const SEOUL = { latitude: 37.5665, longitude: 126.978 }
const JEJU = { latitude: 33.4996, longitude: 126.5312 }
const SIZE = { width: 800, height: 600 }

const createPlace = (name: string, position: typeof SEOUL): MemoPlace => ({ name, address: '', ...position })
const createRow = (id: string, position: typeof SEOUL) => createMemoPage({ id, title: id, values: { where: { place: createPlace(id, position) } } })

describe('지도의 자리', () => {
    test('위도와 경도를 점으로, 점을 다시 위도와 경도로 바꾼다', () => {
        expect(projectPosition({ latitude: 0, longitude: 0 }, 0)).toEqual({ x: 128, y: 128 })
        const back = readPoint(projectPosition(SEOUL, 12), 12)
        expect(back.latitude).toBeCloseTo(SEOUL.latitude, 6)
        expect(back.longitude).toBeCloseTo(SEOUL.longitude, 6)
    })

    test('모든 자리가 보이게 맞추고, 하나면 너무 가까이 가지 않는다', () => {
        expect(fitMap([], SIZE)).toEqual(WHOLE_WORLD)
        expect(fitMap([SEOUL], SIZE).zoom).toBeLessThan(MAX_ZOOM)
        const view = fitMap([SEOUL, JEJU], SIZE)
        for (const position of [SEOUL, JEJU]) {
            const { x, y } = locateOnMap(position, view)
            expect(Math.abs(x)).toBeLessThan(SIZE.width / 2)
            expect(Math.abs(y)).toBeLessThan(SIZE.height / 2)
        }
        expect(Math.abs(locateOnMap(SEOUL, zoomMap(view, 1)).y)).toBeGreaterThan(SIZE.height / 4)
    })

    test('가까이 가도 누른 곳은 그 자리에 있다', () => {
        const view = { center: JEJU, zoom: 8 }
        const anchor = { x: 120, y: -80 }
        const kept = moveMap(view, anchor).center
        const closer = locateOnMap(kept, zoomMap(view, 2, anchor))
        expect(closer.x).toBeCloseTo(anchor.x, 3)
        expect(closer.y).toBeCloseTo(anchor.y, 3)
        expect(zoomMap(view, 99).zoom).toBe(MAX_ZOOM)
        expect(zoomMap(view, -99).zoom).toBe(MIN_ZOOM)
    })

    test('화면을 덮는 그림만 부르고, 날짜 변경선을 넘으면 이어서 부른다', () => {
        const tiles = listTiles({ center: SEOUL, zoom: 10 }, SIZE)
        expect(tiles.length).toBeLessThanOrEqual(20)
        expect(Math.min(...tiles.map(({ left }) => left))).toBeLessThanOrEqual(-SIZE.width / 2)
        const turned = listTiles({ center: { latitude: 0, longitude: 180 }, zoom: 3 }, SIZE)
        expect(turned.every(({ x, y }) => x >= 0 && x < 8 && y >= 0 && y < 8)).toBe(true)
        expect(new Set(turned.map(({ x }) => x)).has(0)).toBe(true)
        expect(locateOnMap({ latitude: 0, longitude: -179 }, { center: { latitude: 0, longitude: 179 }, zoom: 3 }).x).toBeGreaterThan(0)
    })
})

describe('지도에 보이는 행', () => {
    const source = createMemoSource({
        id: 'rows',
        databaseId: 'trip',
        properties: [
            createMemoProperty('title', { id: 'name' }),
            createMemoProperty('place', { id: 'where', name: '어디' }),
            createMemoProperty('place', { id: 'sleep', name: '숙소', position: 'a1' }),
        ],
    })

    test('고른 속성의 자리를, 고르지 않았으면 첫 번째 속성의 자리를 보인다', () => {
        const view = createMemoView({ id: 'map', pageId: 'trip', sourceId: 'rows', type: 'map' })
        expect(findPlaceProperty(source, view)?.id).toBe('where')
        expect(findPlaceProperty(source, { config: { map: { propertyId: 'sleep', height: 'medium' } } })?.id).toBe('sleep')
        expect(findPlaceProperty(createMemoSource({ id: 'other', databaseId: 'trip' }), view)).toBeNull()
    })

    test('겹치는 자리는 하나로 모은다', () => {
        const rows = [createRow('a', SEOUL), createRow('b', { ...SEOUL, latitude: 37.567 }), createRow('c', JEJU), createMemoPage({ id: 'd' })]
        const placed = listPlacedRows(rows, source.properties[1]!)
        expect(placed.map(({ page }) => page.id)).toEqual(['a', 'b', 'c'])
        const pins = gatherPins(placed, fitMap([SEOUL, JEJU], SIZE))
        expect(pins.map((pin) => pin.rows.map(({ page }) => page.id))).toEqual([['a', 'b'], ['c']])
    })
})

describe('자리 읽기', () => {
    test.each([
        ['37.5665, 126.9780', SEOUL],
        ['37.5665 126.978', SEOUL],
        ['https://www.google.com/maps/place/x/@37.1,126.1,17z/data=!3m1!4b1!4m6!3m5!8m2!3d37.5665!4d126.978!16s', SEOUL],
        ['https://www.google.com/maps/@37.5665,126.978,15z', SEOUL],
        ['https://maps.apple.com/?ll=37.5665,126.978&q=x', SEOUL],
        ['https://www.google.com/maps?q=37.5665%2C126.978', SEOUL],
        ['https://map.kakao.com/link/map/시청,37.5665,126.978', SEOUL],
        ['https://www.openstreetmap.org/#map=15/37.5665/126.978', SEOUL],
        ['https://www.openstreetmap.org/?mlat=37.5665&mlon=126.978#map=15/1/2', SEOUL],
        ['서울 시청', null],
        ['97.1, 126.9', null],
        ['https://maps.app.goo.gl/abc', null],
        ['', null],
    ])('%s', (text, position) => {
        expect(parsePosition(text)).toEqual(position)
    })
})

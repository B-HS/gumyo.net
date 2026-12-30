import { describe, expect, test } from 'bun:test'
import { type DrawingItem, type DrawingStroke, readDrawing, writeDrawing } from '@features/memo/drawing/drawing'
import {
    eraseAt,
    erasePartAt,
    findAt,
    findInside,
    getItemBox,
    listPoints,
    makeSpace,
    moveItem,
    scaleItem,
    toShape,
} from '@features/memo/drawing/drawing-items'

const LINE: DrawingStroke = { type: 'stroke', tool: 'pen', color: 'black', size: 4, points: [0, 0, 0.5, 100, 0, 0.5] }
const DOT: DrawingStroke = { type: 'stroke', tool: 'marker', color: 'red', size: 6, points: [50, 200, 1] }
const FRAME: DrawingItem = { type: 'shape', shape: 'rectangle', color: 'blue', size: 2, x: 200, y: 200, width: 100, height: 50 }
const WORDS: DrawingItem = { type: 'text', text: '우유\nmilk', color: 'black', size: 20, x: 400, y: 300 }
const PHOTO: DrawingItem = { type: 'picture', data: 'data:image/png;base64,AA==', x: 0, y: 400, width: 200, height: 100 }

const trace = (places: readonly (readonly [number, number])[]): DrawingStroke => ({ ...LINE, points: places.flatMap(([x, y]) => [x, y, 0.5]) })
const round = (width: number, height: number) =>
    trace(
        Array.from({ length: 41 }, (_, index) => [
            300 + (width / 2) * Math.cos((index / 40) * 2 * Math.PI),
            300 + (height / 2) * Math.sin((index / 40) * 2 * Math.PI),
        ]),
    )

test('점을 셋씩 읽는다', () => {
    expect(listPoints(LINE)).toEqual([
        { x: 0, y: 0, pressure: 0.5 },
        { x: 100, y: 0, pressure: 0.5 },
    ])
})

describe('지우개', () => {
    test('점 사이의 선에 닿아도 그 획을 지우고, 닿지 않은 것은 둔다', () => {
        expect(eraseAt([LINE, DOT], { x: 50, y: 8 }, 10)).toEqual([DOT])
        expect(eraseAt([LINE, DOT], { x: 52, y: 205 }, 10)).toEqual([LINE])
        expect(eraseAt([LINE, DOT], { x: 300, y: 100 }, 10)).toEqual([LINE, DOT])
    })

    test('도형은 선에 닿아야 지우고, 올려놓은 사진은 지우지 않는다', () => {
        expect(eraseAt([FRAME, PHOTO], { x: 250, y: 225 }, 10)).toEqual([FRAME, PHOTO])
        expect(eraseAt([FRAME, PHOTO], { x: 250, y: 201 }, 10)).toEqual([PHOTO])
        expect(eraseAt([PHOTO], { x: 50, y: 450 }, 10)).toEqual([PHOTO])
    })

    test('부분 지우개는 닿은 자리만 지워 획을 둘로 나눈다', () => {
        const parts = erasePartAt([LINE], { x: 50, y: 0 }, 10)
        expect(parts).toHaveLength(2)
        const [left, right] = parts.map((part) => (part.type === 'stroke' ? listPoints(part) : []))
        expect(left?.at(-1)?.x).toBeLessThan(40)
        expect(right?.[0]?.x).toBeGreaterThan(60)
        expect(erasePartAt([DOT], { x: 50, y: 200 }, 10)).toEqual([])
    })
})

describe('고르기', () => {
    test('누른 자리의 맨 위 것을 묶음과 함께 고른다', () => {
        expect(findAt([PHOTO, { ...LINE, points: [0, 420, 1, 100, 420, 1] }], { x: 50, y: 420 }, 5)).toEqual([1])
        expect(findAt([{ ...LINE, group: 'a' }, DOT, { ...FRAME, group: 'a' }], { x: 50, y: 0 }, 5)).toEqual([0, 2])
        expect(findAt([LINE], { x: 500, y: 500 }, 5)).toEqual([])
    })

    test('둘러싼 것은 가운데가 안에 있는 것이다', () => {
        const outline = [
            { x: 150, y: 150 },
            { x: 450, y: 150 },
            { x: 450, y: 380 },
            { x: 150, y: 380 },
        ]
        expect(findInside([LINE, FRAME, WORDS, PHOTO], outline)).toEqual([1, 2])
    })

    test('옮기고, 한 모서리를 두고 키운다', () => {
        expect(moveItem(FRAME, 10, -20)).toEqual({ ...FRAME, x: 210, y: 180 })
        expect(scaleItem(FRAME, { x: 200, y: 200 }, 2)).toEqual({ ...FRAME, width: 200, height: 100 })
        expect(scaleItem(LINE, { x: 0, y: 0 }, 2)).toEqual({ ...LINE, size: 8, points: [0, 0, 0.5, 200, 0, 0.5] })
    })

    test('글의 상자는 줄의 수만큼 높다', () => {
        expect(getItemBox(WORDS)).toMatchObject({ left: 400, top: 300, bottom: 352 })
    })
})

test('공간 넣기는 그 자리 아래의 것만 내린다', () => {
    expect(makeSpace([LINE, FRAME], 100, 60)).toEqual([LINE, { ...FRAME, y: 260 }])
})

describe('도형 맞추기', () => {
    test('곧은 획, 네모난 획, 둥근 획을 알아본다', () => {
        expect(
            toShape(
                trace([
                    [0, 0],
                    [50, 2],
                    [100, 0],
                    [200, 1],
                ]),
            ),
        ).toMatchObject({ shape: 'line', width: 200, height: 1 })
        expect(
            toShape(
                trace([
                    [0, 0],
                    [100, 0],
                    [200, 0],
                    [200, 100],
                    [100, 100],
                    [0, 100],
                    [0, 4],
                ]),
            ),
        ).toMatchObject({ shape: 'rectangle', width: 200 })
        expect(toShape(round(200, 120))).toMatchObject({ shape: 'ellipse', x: 200, width: 200 })
    })

    test('글씨 같은 획은 그대로 둔다', () => {
        expect(
            toShape(
                trace([
                    [0, 0],
                    [40, 60],
                    [80, 0],
                    [120, 60],
                ]),
            ),
        ).toBeNull()
        expect(toShape(round(30, 30))).toBeNull()
    })
})

describe('저장한 그림 읽기', () => {
    test('쓴 것을 그대로 읽는다', () => {
        const drawing = { width: 1000, height: 600, items: [LINE, FRAME, WORDS, PHOTO] }
        expect(readDrawing(writeDrawing(drawing))).toEqual(drawing)
    })

    test('획만 있던 첫 버전도 읽는다', () => {
        const { type, ...stroke } = LINE
        expect(readDrawing(JSON.stringify({ version: 1, width: 1000, height: 300, strokes: [stroke] }))).toEqual({
            width: 1000,
            height: 300,
            items: [{ type, ...stroke }],
        })
    })

    test.each([
        '',
        '{}',
        JSON.stringify({ version: 3, width: 1000, height: 300, items: [] }),
        JSON.stringify({ version: 2, width: 1000, height: 300, items: [{ ...PHOTO, data: 'https://example.com/a.png' }] }),
    ])('모르는 모양은 열지 않는다: %s', (text) => {
        expect(readDrawing(text)).toBeNull()
    })
})

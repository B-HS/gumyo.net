import { describe, expect, test } from 'bun:test'
import { type DrawingStroke, eraseAt, listPoints, readDrawing } from '@features/memo/drawing/drawing'

const LINE: DrawingStroke = { tool: 'pen', color: 'black', size: 4, points: [0, 0, 0.5, 100, 0, 0.5] }
const DOT: DrawingStroke = { tool: 'marker', color: 'red', size: 6, points: [50, 200, 1] }

test('점을 셋씩 읽는다', () => {
    expect(listPoints(LINE)).toEqual([
        { x: 0, y: 0, pressure: 0.5 },
        { x: 100, y: 0, pressure: 0.5 },
    ])
})

describe('지우개', () => {
    test('점 사이의 선에 닿아도 그 획을 지운다', () => {
        expect(eraseAt([LINE, DOT], 50, 8, 10)).toEqual([DOT])
    })

    test('점 하나인 획도 지우고, 닿지 않은 것은 둔다', () => {
        expect(eraseAt([LINE, DOT], 52, 205, 10)).toEqual([LINE])
        expect(eraseAt([LINE, DOT], 300, 100, 10)).toEqual([LINE, DOT])
    })
})

describe('저장한 그림 읽기', () => {
    test('쓴 것을 그대로 읽는다', () => {
        expect(readDrawing(JSON.stringify({ version: 1, width: 1000, height: 300, strokes: [LINE] }))).toEqual({
            width: 1000,
            height: 300,
            strokes: [LINE],
        })
    })

    test.each(['', '{}', JSON.stringify({ version: 2, width: 1000, height: 300, strokes: [] })])('모르는 모양은 열지 않는다: %s', (text) => {
        expect(readDrawing(text)).toBeNull()
    })
})

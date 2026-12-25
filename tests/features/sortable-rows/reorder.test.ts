import { describe, expect, test } from 'bun:test'
import { reorderItems, resolveReorder } from '@features/sortable-rows/reorder'

const ROW_IDS = ['row-a', 'row-b', 'row-c']

describe('resolveReorder', () => {
    test('키 위치로 이동 정보를 만든다', () => {
        expect(resolveReorder(ROW_IDS, 'row-c', 'row-a')).toEqual({ from: 2, to: 0 })
    })

    test('같은 키거나 목록에 없는 키면 null 을 돌려준다', () => {
        expect(resolveReorder(ROW_IDS, 'row-a', 'row-a')).toBeNull()
        expect(resolveReorder(ROW_IDS, 'row-a', 'row-z')).toBeNull()
    })
})

describe('reorderItems', () => {
    test('원본을 바꾸지 않고 이동한 순서를 돌려준다', () => {
        const moved = reorderItems(ROW_IDS, { from: 0, to: 2 })
        expect(moved).toEqual(['row-b', 'row-c', 'row-a'])
        expect(ROW_IDS).toEqual(['row-a', 'row-b', 'row-c'])
    })
})

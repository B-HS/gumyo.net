import { describe, expect, test } from 'bun:test'
import { clampPage, createPagination, getPageOffset, getPaginationItems, parsePageParam } from '@shared/lib/pagination'

const LIMIT = 20

const toLabels = (page: number, totalPages: number) => getPaginationItems(page, totalPages).map((item) => (item.kind === 'page' ? item.page : '…'))

describe('createPagination', () => {
    test('전체 개수를 쪽 크기로 올림해 전체 쪽수를 계산한다', () => {
        expect(createPagination({ page: 1, limit: LIMIT, total: 21 })).toEqual({ page: 1, limit: LIMIT, total: 21, totalPages: 2 })
        expect(createPagination({ page: 2, limit: LIMIT, total: 40 }).totalPages).toBe(2)
    })

    test('항목이 없으면 전체 쪽수는 0 이다', () => {
        expect(createPagination({ page: 1, limit: LIMIT, total: 0 }).totalPages).toBe(0)
    })
})

describe('clampPage', () => {
    test('범위를 넘으면 마지막 쪽, 0 이하면 첫 쪽이다', () => {
        expect(clampPage(3, 3)).toBe(3)
        expect(clampPage(9, 3)).toBe(3)
        expect([0, -5].map((page) => clampPage(page, 3))).toEqual([1, 1])
    })

    test('숫자가 아니면 첫 쪽이고 소수는 버린다', () => {
        expect(clampPage(Number.NaN, 3)).toBe(1)
        expect(clampPage(2.9, 3)).toBe(2)
    })

    test('전체 쪽수가 0 이어도 첫 쪽이라 건너뛸 수가 음수가 되지 않는다', () => {
        expect(clampPage(1, 0)).toBe(1)
        expect(getPageOffset(clampPage(4, 0), LIMIT)).toBe(0)
    })
})

describe('getPageOffset', () => {
    test('첫 쪽은 0 이고 쪽마다 크기만큼 늘어난다', () => {
        expect([1, 2, 3].map((page) => getPageOffset(page, LIMIT))).toEqual([0, 20, 40])
    })
})

describe('parsePageParam', () => {
    test('양의 정수를 읽고 값이 여러 개면 첫 번째를 읽는다', () => {
        expect(parsePageParam('3')).toBe(3)
        expect(parsePageParam(['2', '9'])).toBe(2)
    })

    test('값이 없으면 첫 쪽이다', () => {
        expect([undefined, null, []].map((value) => parsePageParam(value))).toEqual([1, 1, 1])
    })

    test.each(['', 'abc', '0', '-2', '2.5', '01', '1e3', ' 2', '9007199254740992'])('%p 는 잘못된 값이다', (value) => {
        expect(parsePageParam(value)).toBeNull()
    })

    test('사이트가 정한 상한까지만 받는다', () => {
        expect(parsePageParam('999999', 999_999)).toBe(999_999)
        expect(parsePageParam('1000000', 999_999)).toBeNull()
    })
})

describe('getPaginationItems', () => {
    test('쪽이 없으면 빈 목록이다', () => {
        expect(getPaginationItems(1, 0)).toEqual([])
    })

    test('쪽수가 적으면 모든 번호를 보인다', () => {
        expect(toLabels(1, 1)).toEqual([1])
        expect(toLabels(2, 3)).toEqual([1, 2, 3])
        expect(toLabels(1, 4)).toEqual([1, 2, 3, 4])
    })

    test('현재 쪽 주변과 처음, 끝만 남기고 건너뛴 구간은 줄임표로 보인다', () => {
        expect(toLabels(1, 10)).toEqual([1, 2, '…', 10])
        expect(toLabels(5, 10)).toEqual([1, '…', 4, 5, 6, '…', 10])
        expect(toLabels(10, 10)).toEqual([1, '…', 9, 10])
    })

    test('한 쪽만 건너뛰면 줄임표 대신 번호를 보인다', () => {
        expect(toLabels(3, 10)).toEqual([1, 2, 3, 4, '…', 10])
        expect(toLabels(8, 10)).toEqual([1, '…', 7, 8, 9, 10])
        expect(toLabels(4, 10)).toEqual([1, 2, 3, 4, 5, '…', 10])
    })

    test('범위를 벗어난 현재 쪽은 가장 가까운 쪽으로 맞춘다', () => {
        expect(toLabels(0, 10)).toEqual([1, 2, '…', 10])
        expect(toLabels(99, 10)).toEqual([1, '…', 9, 10])
    })

    test('줄임표는 서로 다른 키를 가진다', () => {
        const keys = getPaginationItems(5, 10).flatMap((item) => (item.kind === 'ellipsis' ? [item.key] : []))

        expect(keys).toHaveLength(2)
        expect(new Set(keys).size).toBe(keys.length)
    })
})

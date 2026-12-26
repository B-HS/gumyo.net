import { describe, expect, test } from 'bun:test'
import { createChartSearchHref, parseChartSearch, readColumns, writeColumns } from '@widgets/rbms/search/chart-search-address'

const DEFAULTS = { q: undefined, mode: undefined, level: undefined, sort: 'title', page: 1, limit: 20 } as const

describe('차트 검색의 주소', () => {
    test('조건을 읽고 같은 주소로 다시 쓴다', () => {
        const params = parseChartSearch({ q: ' a b ', mode: 'BEAT_7K', level: '0', sort: 'notes', page: '3' })

        expect(params).toEqual({ q: 'a b', mode: 'BEAT_7K', level: 0, sort: 'notes', page: 3, limit: 20 })
        expect(createChartSearchHref(params, readColumns('md5,mode'))).toBe('/search?q=a%20b&mode=BEAT_7K&level=0&sort=notes&page=3&cols=mode,md5')
    })

    test('서버가 거절할 값은 기본값이 된다', () => {
        expect(parseChartSearch({})).toEqual(DEFAULTS)
        expect(parseChartSearch({ q: ' ', mode: 'x'.repeat(17), level: '-1', sort: 'zzz', page: '0' })).toEqual(DEFAULTS)
        expect(parseChartSearch({ level: '1.5', page: 'abc' })).toEqual(DEFAULTS)
        expect(parseChartSearch({ q: 'a'.repeat(300) }).q).toHaveLength(255)
    })

    test('기본값은 주소에 쓰지 않는다', () => {
        expect(createChartSearchHref(DEFAULTS, readColumns(null))).toBe('/search')
    })

    test('열은 표의 순서로 쓰고 모두 끄면 기본값으로 돌아간다', () => {
        expect(readColumns(null)).toEqual(['mode', 'level', 'notes', 'bpm'])
        expect(readColumns('bpm,unknown,mode')).toEqual(['mode', 'bpm'])
        expect(writeColumns(['md5', 'level'])).toBe('level,md5')
        expect(writeColumns(['bpm', 'notes', 'level', 'mode'])).toBeNull()
        expect(writeColumns([])).toBe('')
    })
})

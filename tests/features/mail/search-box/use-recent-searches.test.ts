import { beforeEach, describe, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { useRecentSearches } from '@features/mail/search-box/use-recent-searches'
import { clearSessionData } from '@shared/mail/lib/clear-session-data'

const STORAGE_KEY = 'mail-recent-searches'

const store = (value: string) => localStorage.setItem(STORAGE_KEY, value)
const readStored = (): unknown => JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')

const renderRecentSearches = (terms: string[] = []) => {
    const { result } = renderHook(() => useRecentSearches())
    act(() => terms.forEach((term) => result.current.add(term)))
    return result
}

beforeEach(() => localStorage.clear())

describe('저장된 검색어', () => {
    test('처음 그릴 때 읽는다', () => {
        store(JSON.stringify(['alpha', 'beta']))

        expect(renderRecentSearches().current.recentSearches).toEqual(['alpha', 'beta'])
    })

    test.each([
        ['JSON 이 아니면', '{', []],
        ['배열이 아니면', '{"a":1}', []],
        ['글자가 아닌 값이 섞이면', '["alpha",1,null]', ['alpha']],
    ])('%s 쓸 수 있는 것만 남긴다', (_name, stored, expected) => {
        store(stored)

        expect(renderRecentSearches().current.recentSearches).toEqual(expected)
    })

    test('세션 정리가 지우면 화면의 목록도 빈다', async () => {
        const result = renderRecentSearches(['alpha'])

        await act(() => clearSessionData())

        expect(result.current.recentSearches).toEqual([])
    })
})

describe('더하기', () => {
    test('새 검색어를 앞에 두고 저장한다', () => {
        const result = renderRecentSearches(['first', 'second'])

        expect(result.current.recentSearches).toEqual(['second', 'first'])
        expect(readStored()).toEqual(['second', 'first'])
    })

    test('이미 있는 검색어는 앞으로 옮긴다', () => {
        expect(renderRecentSearches(['a', 'b', 'a']).current.recentSearches).toEqual(['a', 'b'])
    })

    test('다섯 개까지만 남긴다', () => {
        expect(renderRecentSearches(['1', '2', '3', '4', '5', '6']).current.recentSearches).toEqual(['6', '5', '4', '3', '2'])
    })

    test('앞뒤 공백을 빼고 빈 검색어는 무시한다', () => {
        expect(renderRecentSearches(['   ', ' a ']).current.recentSearches).toEqual(['a'])
    })
})

test('하나만 지운다', () => {
    const result = renderRecentSearches(['keep', 'drop'])

    act(() => result.current.remove('drop'))

    expect(result.current.recentSearches).toEqual(['keep'])
    expect(readStored()).toEqual(['keep'])
})

test('모두 지운다', () => {
    const result = renderRecentSearches(['x'])

    act(() => result.current.clear())

    expect(result.current.recentSearches).toEqual([])
    expect(readStored()).toEqual([])
})

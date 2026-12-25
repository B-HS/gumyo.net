import { beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { createSearch, mergeSearch, readFirstParam, updateSearchParams } from '@shared/lib/search-params'

const BASE_PATH = '/trips'

const setLocation = (path: string) => window.history.replaceState(null, '', path)

describe('createSearch', () => {
    test('넘긴 순서를 지키고 빈 값을 뺀다', () => {
        expect(createSearch({ category: 3, tags: '1,2', q: '', notice: null, status: undefined, page: 2 })).toBe('?category=3&tags=1,2&page=2')
    })

    test('공백은 %20, 쉼표는 그대로 둔다', () => {
        expect(createSearch({ q: '가 나&다', tags: '1,2' })).toBe('?q=%EA%B0%80%20%EB%82%98%26%EB%8B%A4&tags=1,2')
    })

    test('남는 값이 없으면 빈 문자열이고 0 은 값이다', () => {
        expect(createSearch({})).toBe('')
        expect(createSearch({ q: '' })).toBe('')
        expect(createSearch({ offset: 0 })).toBe('?offset=0')
    })

    test('길이를 자르다 반만 남은 이모지는 mergeSearch 처럼 대체 문자로 바꾼다', () => {
        const q = 'a\u{1F600}'.slice(0, 2)

        expect(createSearch({ q })).toBe('?q=a%EF%BF%BD')
        expect(createSearch({ q })).toBe(mergeSearch('', { q }))
        expect(createSearch({ q: 'a\u{1F600}' })).toBe('?q=a%F0%9F%98%80')
    })
})

describe('mergeSearch', () => {
    test('값을 넣고 바꾼다', () => {
        expect(mergeSearch('', { comments: 2 })).toBe('?comments=2')
        expect(mergeSearch('?comments=2', { comments: 5 })).toBe('?comments=5')
    })

    test('다른 값은 그대로 둔다', () => {
        expect(mergeSearch('?ref=home&comments=3', { comments: 4 })).toBe('?ref=home&comments=4')
        expect(mergeSearch('ref=home&comments=3', { comments: null })).toBe('?ref=home')
        expect(mergeSearch('?tag=a&tag=b', { page: 2 })).toBe('?tag=a&tag=b&page=2')
    })

    test.each([null, undefined, ''])('%p 를 넘기면 그 값을 지운다', (value) => {
        expect(mergeSearch('?comments=3', { comments: value })).toBe('')
    })

    test('이름이 같은 값이 여러 개면 하나로 줄인다', () => {
        expect(mergeSearch('?comments=2&comments=9', { comments: 3 })).toBe('?comments=3')
        expect(mergeSearch('?comments=2&comments=9', { comments: null })).toBe('')
    })

    test('여러 값을 한 번에 바꾼다', () => {
        expect(mergeSearch('?error=denied&error_description=a&tab=b', { error: null, error_description: null })).toBe('?tab=b')
        expect(mergeSearch('?lang=ko&source=a&period=7', { lang: 'en', source: '' })).toBe('?lang=en&period=7')
    })
})

describe('updateSearchParams', () => {
    beforeEach(() => setLocation(BASE_PATH))

    test('값을 넣고, 지우면 물음표 없이 경로만 남긴다', () => {
        updateSearchParams({ route: 'ICN-KIX' })
        expect(window.location.pathname).toBe(BASE_PATH)
        expect(window.location.search).toBe('?route=ICN-KIX')

        updateSearchParams({ route: null })
        expect(window.location.href).toBe(`${window.location.origin}${BASE_PATH}`)
    })

    test('같은 키는 덮어쓰고 다른 키는 남긴다', () => {
        setLocation(`${BASE_PATH}?view=day&route=ICN-KIX`)
        updateSearchParams({ route: 'ICN-FUK' })
        expect(window.location.search).toBe('?view=day&route=ICN-FUK')
    })

    test('값이 그대로면 기록을 건드리지 않는다', () => {
        setLocation(`${BASE_PATH}?tags=1,2&q=a%20b`)
        const replaceState = spyOn(window.history, 'replaceState')
        const pushState = spyOn(window.history, 'pushState')

        updateSearchParams({ tags: '1,2' })
        updateSearchParams({ route: null }, 'pushState')
        expect(replaceState).not.toHaveBeenCalled()
        expect(pushState).not.toHaveBeenCalled()

        updateSearchParams({ tags: '3' })
        expect(replaceState).toHaveBeenCalledTimes(1)

        updateSearchParams({ tags: '4' }, 'pushState')
        expect(pushState).toHaveBeenCalledTimes(1)
        expect(replaceState).toHaveBeenCalledTimes(1)

        replaceState.mockRestore()
        pushState.mockRestore()
    })
})

describe('readFirstParam', () => {
    test('여러 개면 첫 번째 값을 읽는다', () => {
        expect(readFirstParam(['a', 'b'])).toBe('a')
        expect(readFirstParam('a')).toBe('a')
        expect(readFirstParam([])).toBeUndefined()
        expect(readFirstParam(undefined)).toBeUndefined()
    })
})

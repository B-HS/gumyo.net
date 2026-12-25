import { expect, test } from 'bun:test'
import { z } from 'zod'
import {
    booleanParam,
    createDetailHref,
    createEnumParam,
    createListHref,
    createListSearch,
    createResetHref,
    dateParam,
    hasListConditions,
    pageParam,
    parseListQuery,
    textParam,
} from '@shared/gumyo/lib/list-query'

const PATHNAME = '/admin/users'

const schema = z.object({
    q: textParam,
    banned: booleanParam,
    from: dateParam,
    sort: createEnumParam(['email', 'createdAt']),
    order: createEnumParam(['asc', 'desc']),
    page: pageParam,
})

test('주소의 조건을 읽고 없는 값은 비워 둔다', () => {
    expect(parseListQuery(schema, { q: ' kim ', banned: 'false', from: '2026-12-25', sort: 'email', order: 'asc', page: '3' })).toEqual({
        q: 'kim',
        banned: false,
        from: '2026-12-25',
        sort: 'email',
        order: 'asc',
        page: 3,
    })
    expect(parseListQuery(schema, {})).toEqual({ page: 1 })
})

test('틀린 값은 오류가 아니라 없는 값이다', () => {
    expect(parseListQuery(schema, { q: '  ', banned: '1', from: '2026-02-30', sort: 'password', order: 'up', page: '0' })).toEqual({ page: 1 })
})

test('주소 글자로도 읽고 되풀이된 이름은 첫 값을 쓴다', () => {
    expect(parseListQuery(schema, 'q=kim&q=lee&page=2')).toEqual({ q: 'kim', page: 2 })
    expect(parseListQuery(schema, { q: ['kim', 'lee'] })).toEqual({ q: 'kim', page: 1 })
})

test('조건을 바꾸면 1쪽으로 돌아가고 쪽을 옮기면 조건이 남는다', () => {
    const query = { q: 'a&b', banned: false, page: 4 }

    expect(createListHref(PATHNAME, query, { banned: true })).toBe('/admin/users?q=a%26b&banned=true')
    expect(createListHref(PATHNAME, query, { q: undefined })).toBe('/admin/users?banned=false')
    expect(createListHref(PATHNAME, query, { page: 5 })).toBe('/admin/users?q=a%26b&banned=false&page=5')
    expect(createListHref(PATHNAME, query, { page: 1 })).toBe('/admin/users?q=a%26b&banned=false')
})

test('초기화는 정렬만 남긴다', () => {
    const query = { q: 'kim', sort: 'email', order: 'asc', page: 2 }

    expect(createResetHref({ pathname: PATHNAME, query })).toBe('/admin/users?sort=email&order=asc')
    expect(hasListConditions(query)).toBe(true)
    expect(hasListConditions({ sort: 'email', order: 'asc', page: 2, q: undefined })).toBe(false)
    expect(hasListConditions({ banned: false })).toBe(true)
})

test('상세 주소는 목록의 조건과 쪽을 하나에 담고 다시 읽힌다', () => {
    const query = { q: 'kim & 이', page: 2 }
    const href = createDetailHref('/admin/users/u1', createListSearch(query))

    expect(createDetailHref('/admin/users/u1', createListSearch({ q: 'kim', page: 2 }))).toBe('/admin/users/u1?list=q%3Dkim%26page%3D2')
    expect(createDetailHref('/admin/users/u1', createListSearch({ page: 1 }))).toBe('/admin/users/u1?list=page%3D1')
    expect(parseListQuery(schema, new URL(href, 'http://localhost').searchParams.get('list') ?? '')).toEqual(query)
})

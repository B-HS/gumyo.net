import { expect, test } from 'bun:test'
import { countKindUsage, resolveKindReplacements } from '@features/trip/schedule-kinds-form/resolve-kind-replacements'

const USAGE = { a: 2, b: 1 }

test('지운 종류에서 옮겨 온 일정까지 센다', () => {
    expect(countKindUsage('b', USAGE, { a: 'b' }, ['b', 'c'])).toEqual({ total: 3, moved: 2 })
    expect(countKindUsage('c', USAGE, { a: 'b' }, ['b', 'c'])).toEqual({ total: 0, moved: 0 })
})

test('되돌린 삭제의 대체는 세지 않는다', () => {
    expect(countKindUsage('b', USAGE, { a: 'b' }, ['a', 'b', 'c'])).toEqual({ total: 1, moved: 0 })
})

test('대체한 종류를 이어서 지우면 앞의 대체도 새 종류를 가리킨다', () => {
    const first = resolveKindReplacements({ removedId: 'a', replacementId: 'b', replacements: {}, keptIds: ['b', 'c'] })

    expect(resolveKindReplacements({ removedId: 'b', replacementId: 'c', replacements: first, keptIds: ['c'] })).toEqual({ a: 'c', b: 'c' })
})

test('되돌린 뒤 반대로 지워도 대체가 서로를 가리키지 않는다', () => {
    expect(resolveKindReplacements({ removedId: 'b', replacementId: 'a', replacements: { a: 'b' }, keptIds: ['a', 'c'] })).toEqual({ b: 'a' })
})

test('쓰는 일정이 없으면 대체를 남기지 않는다', () => {
    expect(resolveKindReplacements({ removedId: 'c', replacementId: null, replacements: { a: 'b' }, keptIds: ['b'] })).toEqual({ a: 'b' })
})

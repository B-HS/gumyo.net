import { expect, test } from 'bun:test'
import { createLruCache } from '@shared/luck/server/lru-cache'

test('가장 오래 쓰지 않은 값부터 버린다', () => {
    const cache = createLruCache<number>(2)
    cache.set('a', 1)
    cache.set('b', 2)
    cache.get('a')
    cache.set('c', 3)

    expect(cache.get('a')).toBe(1)
    expect(cache.get('b')).toBeUndefined()
    expect(cache.get('c')).toBe(3)
    expect(cache.size()).toBe(2)
})

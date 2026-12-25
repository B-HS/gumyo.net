import { expect, test } from 'bun:test'
import { FRESH_CACHE_HEADER, getCacheHeader } from '@shared/luck/lib/cache-header'

test('지난 회차만 오래 보관한다', () => {
    expect(getCacheHeader(1254, 1255)).toBe('public, max-age=86400, s-maxage=604800')
    expect(getCacheHeader(1255, 1255)).toBe(FRESH_CACHE_HEADER)
    expect(getCacheHeader(1256, 1255)).toBe(FRESH_CACHE_HEADER)
})

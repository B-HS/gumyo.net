import { describe, expect, test } from 'bun:test'
import { createExpiry, findPublicationOf, getLastDay, hasEnded, isSlug, NEW_PUBLICATION, toSlug } from '@entities/memo/publication/publication'
import { createMemoFolder, createMemoPage } from '@tests/support/create-memo-page'

const createPublication = (pageId: string, includesChildren: boolean) => ({
    ...NEW_PUBLICATION,
    pageId,
    slug: pageId,
    includesChildren,
    createdAt: '2026-12-29T00:00:00.000Z',
})

describe('배포', () => {
    test('쓸 수 있는 주소를 가린다', () => {
        expect(['weekly-notes', 'abc', 'a1-b2'].every(isSlug)).toBe(true)
        expect(['ab', 'Weekly', '-abc', 'abc-', 'a--b', '주간', 'a'.repeat(81)].some(isSlug)).toBe(false)
        expect(toSlug('Weekly Notes_2')).toBe('weekly-notes-2')
    })

    test('고른 날의 끝까지 보인다', () => {
        const expiresAt = createExpiry('2026-12-31')
        expect(expiresAt).toBe(new Date('2027-01-01T00:00:00').toISOString())
        expect(getLastDay({ expiresAt })).toBe('2026-12-31')
        expect(hasEnded({ expiresAt }, new Date('2026-12-31T23:59:00').getTime())).toBe(false)
        expect(hasEnded({ expiresAt }, new Date('2027-01-01T00:00:00').getTime())).toBe(true)
        expect(getLastDay({ expiresAt: null })).toBeNull()
    })

    test('메모를 보여 주는 배포를 찾는다', () => {
        const top = createMemoFolder({ id: 'top' })
        const middle = createMemoPage({ id: 'middle', parentId: 'top' })
        const below = createMemoPage({ id: 'below', parentId: 'middle' })
        const pages = new Map([top, middle, below].map((page) => [page.id, page]))
        expect(findPublicationOf(pages, below, [])).toBeNull()
        expect(findPublicationOf(pages, below, [createPublication('middle', false)])).toBeNull()
        expect(findPublicationOf(pages, middle, [createPublication('middle', false)])?.slug).toBe('middle')
        expect(findPublicationOf(pages, below, [createPublication('middle', false), createPublication('top', true)])?.slug).toBe('top')
    })
})

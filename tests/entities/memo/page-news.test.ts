import { expect, test } from 'bun:test'
import { hasNews } from '@entities/memo/page/page-news'
import { createMemoPage } from '@tests/support/create-memo-page'

const page = createMemoPage({ id: 'trip', updatedBy: 'u1', updatedAt: '2026-12-29T03:00:00.000Z' })

test('has news once somebody else has changed it since it was last open', () => {
    expect(hasNews(page, 'me')).toBe(true)
    expect(hasNews({ ...page, visitedAt: '2026-12-29T02:00:00.000Z' }, 'me')).toBe(true)
    expect(hasNews({ ...page, visitedAt: '2026-12-29T03:00:00.000Z' }, 'me')).toBe(false)
})

test('has none for what the user has written, for the trash and for folders', () => {
    expect(hasNews(page, 'u1')).toBe(false)
    expect(hasNews(page, null)).toBe(false)
    expect(hasNews({ ...page, updatedBy: null }, 'me')).toBe(false)
    expect(hasNews({ ...page, trashedAt: page.updatedAt }, 'me')).toBe(false)
    expect(hasNews({ ...page, kind: 'folder' }, 'me')).toBe(false)
})

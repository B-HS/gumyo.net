import { expect, mock, test } from 'bun:test'

const revalidatePath = mock()

mock.module('next/cache', () => ({ revalidatePath }))

const { revalidateSitePath } = await import('@shared/server/revalidate-site-path')

test.each([
    ['/bookmarks', undefined, '/sites/trender/bookmarks'],
    ['/', undefined, '/sites/trender'],
    ['/[locale]/(shell)/boards/[key]', 'page', '/sites/trender/[locale]/(shell)/boards/[key]'],
    ['/', 'layout', '/sites/trender'],
] as const)('%s 를 내부 경로로 바꾼다', (routePath, type, expected) => {
    revalidateSitePath('trender', routePath, type)

    expect(revalidatePath).toHaveBeenLastCalledWith(expected, type)
})

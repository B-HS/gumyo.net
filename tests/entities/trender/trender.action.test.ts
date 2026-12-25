import { beforeEach, describe, expect, mock, test } from 'bun:test'

const updateTag = mock<(tag: string) => void>()
const getHubSession = mock<() => Promise<object | null>>()

mock.module('next/cache', () => ({ updateTag }))
mock.module('@entities/auth/session.server', () => ({ getHubSession }))

const { refreshTrender } = await import('@entities/trender/trender.action')

const callWithAnyInput: (target: unknown) => ReturnType<typeof refreshTrender> = async (target) => Reflect.apply(refreshTrender, undefined, [target])

beforeEach(() => {
    updateTag.mockReset()
    getHubSession.mockReset().mockResolvedValue({ user: { id: 'user-1' } })
})

describe('새로고침', () => {
    test.each([
        [{ type: 'articles' }, 'articles'],
        [{ type: 'articles', id: 7 }, 'trender:article:7'],
        [{ type: 'reports' }, 'reports'],
        [{ type: 'reports', id: 7 }, 'trender:report:7'],
    ] as const)('%p 는 태그 하나를 지운다', async (target, tag) => {
        expect(await refreshTrender(target)).toMatchObject({ success: true })
        expect(updateTag.mock.calls).toEqual([[tag]])
    })

    test('비로그인이면 거절하고 지우지 않는다', async () => {
        getHubSession.mockResolvedValue(null)

        expect(await refreshTrender({ type: 'articles' })).toMatchObject({ success: false, error: { code: 'UNAUTHORIZED', status: 401 } })
        expect(updateTag).not.toHaveBeenCalled()
    })

    test.each([{ type: 'posts' }, { type: 'articles', id: '7' }, { type: 'articles', id: 0 }, 'articles', undefined])(
        '%p 는 거절하고 지우지 않는다',
        async (target) => {
            expect(await callWithAnyInput(target)).toMatchObject({ success: false, error: { code: 'VALIDATION_ERROR' } })
            expect(updateTag).not.toHaveBeenCalled()
        },
    )
})

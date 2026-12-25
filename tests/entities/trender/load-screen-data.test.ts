import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { notFound } from 'next/navigation'
import { loadScreenData } from '@entities/trender/load-screen-data'
import { ApiError } from '@shared/api/api-error'

afterEach(() => mock.restore())

describe('화면의 자료 읽기', () => {
    test('성공하면 자료를 준다', async () => {
        expect(await loadScreenData(async () => [1])).toEqual({ success: true, data: [1] })
    })

    test('500 은 실패 결과가 되고 코드와 상태만 기록한다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => undefined)
        const load = async () => {
            throw new ApiError('INTERNAL_ERROR', '내부 주소')
        }

        expect(await loadScreenData(load)).toMatchObject({ success: false, error: { code: 'INTERNAL_ERROR', status: 500 } })
        expect(logError.mock.calls).toEqual([['[trender] 화면의 자료를 읽지 못했다: INTERNAL_ERROR (500)']])
    })

    test('notFound 는 그대로 던진다', async () => {
        await expect(loadScreenData(async () => notFound())).rejects.toMatchObject({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' })
    })
})

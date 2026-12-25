import { afterAll, afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { sendToUploadServer, toUploadError } from '@entities/upload/send-to-upload-server'

const UPLOAD_URL = 'https://upload.test/upload'
const TICKET = { assetId: 7, s3Key: 'files/7', uploadToken: 'token' }
const FILE = new File(['content'], 'notes.hwp')

class FakeRequest {
    static readonly sent: FakeRequest[] = []

    readonly open = mock<(method: string, url: string) => void>()
    readonly upload: { onprogress?: (event: Pick<ProgressEvent, 'lengthComputable' | 'loaded' | 'total'>) => void } = {}
    withCredentials = false
    status = 0
    responseText = ''
    body: FormData | null = null
    onloadend?: () => void

    send(body: FormData) {
        this.body = body
        FakeRequest.sent.push(this)
    }

    finish(status: number, responseText = '') {
        this.status = status
        this.responseText = responseText
        this.onloadend?.()
    }
}

const originalRequest = globalThis.XMLHttpRequest

const startUpload = (onProgress?: (percent: number) => void) => {
    const result = sendToUploadServer({ uploadUrl: UPLOAD_URL, ticket: TICKET, file: FILE, onProgress })
    const request = FakeRequest.sent.at(-1)
    if (!request) throw new Error('요청을 보내지 않았다')
    return { request, result }
}

const finishUpload = async (status: number, body: unknown) => {
    const { request, result } = startUpload()
    request.finish(status, typeof body === 'string' ? body : JSON.stringify(body))
    return result
}

beforeEach(() => {
    Object.assign(globalThis, { XMLHttpRequest: FakeRequest })
})

afterEach(() => {
    FakeRequest.sent.length = 0
})

afterAll(() => {
    Object.assign(globalThis, { XMLHttpRequest: originalRequest })
})

describe('보내는 내용', () => {
    test('파일과 hub 가 준 값을 쿠키 없이 보낸다', () => {
        const { request } = startUpload()

        expect(request.open.mock.calls).toEqual([['POST', UPLOAD_URL]])
        expect(request.withCredentials).toBe(false)
        expect([...(request.body?.keys() ?? [])]).toEqual(['file', 'assetId', 's3Key', 'uploadToken'])
        expect(request.body?.get('file')).toMatchObject({ name: 'notes.hwp', size: FILE.size })
        expect(['assetId', 's3Key', 'uploadToken'].map((name) => request.body?.get(name))).toEqual(['7', 'files/7', 'token'])
    })

    test('진행률을 받지 않으면 사전 요청이 생기지 않게 듣지 않는다', () => {
        expect(startUpload().request.upload.onprogress).toBeUndefined()
    })
})

describe('진행률', () => {
    test('0부터 100까지의 정수로 알리고 전체 크기를 모르면 알리지 않는다', () => {
        const onProgress = mock()
        const { request } = startUpload(onProgress)

        const events = [
            [true, 0, 3],
            [true, 1, 3],
            [false, 2, 0],
            [true, 3, 3],
        ] as const
        events.forEach(([lengthComputable, loaded, total]) => request.upload.onprogress?.({ lengthComputable, loaded, total }))

        expect(onProgress.mock.calls).toEqual([[0], [33], [100]])
    })
})

describe('결과', () => {
    test('성공하면 주소가 있을 때만 주소를 담는다', async () => {
        expect(await finishUpload(200, { success: true, url: 'https://image.test/a.webp' })).toEqual({ ok: true, url: 'https://image.test/a.webp' })
        expect(await finishUpload(201, { success: true, assetId: 7 })).toEqual({ ok: true })
    })

    test('연결되지 않으면 network 다', async () => {
        expect(await finishUpload(0, '')).toEqual({ ok: false, reason: 'network' })
    })

    test('거절하면 상태와 서버의 문구를 담는다', async () => {
        const message = '저장 공간 한도를 초과했습니다'

        expect(await finishUpload(413, { success: false, error: message })).toEqual({ ok: false, reason: 'rejected', status: 413, message })
        expect(await finishUpload(200, { success: false, error: message })).toEqual({ ok: false, reason: 'rejected', status: 200, message })
    })

    test('코드를 함께 주면 담는다', async () => {
        const body = { success: false, error: 'Quota exceeded', code: 'DRIVE_QUOTA_EXCEEDED' }

        expect(await finishUpload(413, body)).toEqual({
            ok: false,
            reason: 'rejected',
            status: 413,
            code: 'DRIVE_QUOTA_EXCEEDED',
            message: 'Quota exceeded',
        })
    })

    test.each(['<html>Bad Gateway</html>', '', { success: false, error: { code: 'X' } }, { success: true }])(
        '문구를 읽을 수 없는 거절 %p 도 상태를 담는다',
        async (body) => {
            expect(await finishUpload(502, body)).toEqual({ ok: false, reason: 'rejected', status: 502 })
        },
    )

    test('실패를 ApiError 로 바꾸고, 거절은 401 이어도 로그인 만료로 다루지 않는다', () => {
        expect(toUploadError({ ok: false, reason: 'rejected', status: 401, message: '토큰이 만료되었습니다' })).toMatchObject({
            code: 'UPLOAD_FAILED',
            message: '토큰이 만료되었습니다',
            status: 401,
        })
        expect(toUploadError({ ok: false, reason: 'network' })).toMatchObject({ code: 'NETWORK', status: 0 })
        expect(toUploadError({ ok: false, reason: 'invalidResponse' })).toMatchObject({ code: 'INVALID_RESPONSE' })
    })

    test.each([
        { status: 413, code: 'DRIVE_QUOTA_EXCEEDED', expected: 'DRIVE_QUOTA_EXCEEDED' },
        { status: 413, code: undefined, expected: 'UPLOAD_FAILED' },
        { status: 401, code: 'INVALID_TOKEN', expected: 'UPLOAD_FAILED' },
        { status: 403, code: 'UNAUTHORIZED', expected: 'UPLOAD_FAILED' },
    ])('상태 $status 와 코드 $code 의 거절은 $expected 다', ({ status, code, expected }) => {
        expect(toUploadError({ ok: false, reason: 'rejected', status, code })).toMatchObject({ code: expected, status })
    })

    test.each(['ok', '', {}, { success: true, url: 1 }])('해석할 수 없는 성공 %p 는 invalidResponse 다', async (body) => {
        expect(await finishUpload(200, body)).toEqual({ ok: false, reason: 'invalidResponse' })
    })
})

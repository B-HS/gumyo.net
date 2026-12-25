import { beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createObjectStorage } = await import('@shared/server/object-storage')
const { createRouteErrorHandler, successResponse } = await import('@shared/server/route-handler')

const KEY = 'avatar/file.png'
const OBJECT_URL = 'https://storage.example.test/bucket/avatar/file.png'
const BODY = new TextEncoder().encode('image').buffer

const STORAGE_ERROR = { code: 'FILE_STORAGE_UNAVAILABLE', status: 503, details: undefined }

const sendRequest = spyOn(globalThis, 'fetch')
const consoleError = spyOn(console, 'error').mockImplementation(() => {})
const storage = createObjectStorage({ bucketUrl: 'https://storage.example.test/bucket//', accessKeyId: 'key-id', secretAccessKey: 'secret' })

const answer = (...results: readonly (number | Error)[]) =>
    results.forEach((result) => {
        if (typeof result === 'number') sendRequest.mockResolvedValueOnce(new Response(null, { status: result }))
        else sendRequest.mockRejectedValueOnce(result)
    })

const readRequest = (index = 0) => new Request(...(sendRequest.mock.calls[index] ?? ['']))

beforeEach(() => {
    sendRequest.mockReset()
    consoleError.mockClear()
})

describe('요청', () => {
    test('버킷 주소 끝의 빗금을 정리하고 서명해서 저장한다', async () => {
        answer(200)
        await storage.put(KEY, BODY, { contentType: 'image/png', cacheControl: 'public, max-age=31536000, immutable' })
        const { method, url, headers } = readRequest()

        expect([method, url]).toEqual(['PUT', OBJECT_URL])
        expect(headers.get('content-type')).toBe('image/png')
        expect(headers.get('cache-control')).toBe('public, max-age=31536000, immutable')
        expect(headers.get('authorization')).toMatch(/^AWS4-HMAC-SHA256 Credential=key-id\/\d{8}\/auto\/s3\/aws4_request, /)
    })

    test('캐시 값을 넘기지 않으면 머리글을 붙이지 않는다', async () => {
        answer(200)
        await storage.put(KEY, BODY, { contentType: 'image/png' })

        expect(readRequest().headers.has('cache-control')).toBe(false)
    })

    test('삭제는 그 파일의 주소로 DELETE 를 보낸다', async () => {
        answer(204)
        await storage.delete(KEY)

        expect([readRequest().method, readRequest().url]).toEqual(['DELETE', OBJECT_URL])
    })

    test('읽기는 실패한 응답도 그대로 돌려준다', async () => {
        answer(404)
        const response = await storage.get(KEY)

        expect([response.status, readRequest().method, readRequest().url]).toEqual([404, 'GET', OBJECT_URL])
    })
})

describe('실패', () => {
    test('저장과 삭제가 거절되면 던지고 메서드와 상태를 기록한다', async () => {
        answer(403, 401)

        await expect(storage.put(KEY, BODY, { contentType: 'image/png' })).rejects.toMatchObject(STORAGE_ERROR)
        await expect(storage.delete(KEY)).rejects.toMatchObject(STORAGE_ERROR)
        expect(consoleError.mock.calls).toEqual([
            ['[storage] PUT 요청 실패', 403],
            ['[storage] DELETE 요청 실패', 401],
        ])
    })

    test.each([
        ['거절', [403]],
        ['끊긴 연결', [new TypeError('fetch failed'), new TypeError('fetch failed'), new TypeError('fetch failed')]],
    ])('%s 은 같은 503 응답이 되고 기록은 한 번만 남는다', async (_name, results) => {
        answer(...results)
        const handler = createRouteErrorHandler({ messages: { FILE_STORAGE_UNAVAILABLE: 'error.fileStorageUnavailable' } })(async () => {
            await storage.put(KEY, BODY, { contentType: 'image/png' })
            return successResponse(null)
        })
        const response = await handler(new Request('https://trip.test/api/uploads'), undefined)

        expect([response.status, await response.json()]).toEqual([
            503,
            { success: false, error: { code: 'FILE_STORAGE_UNAVAILABLE', message: 'error.fileStorageUnavailable' } },
        ])
        expect(consoleError).toHaveBeenCalledTimes(1)
    })

    test('없는 파일을 지우는 것은 성공이고 없는 버킷에 저장하는 것은 실패다', async () => {
        answer(204, 404, 404)

        expect(await storage.delete(KEY)).toBeUndefined()
        expect(await storage.delete(KEY)).toBeUndefined()
        expect(consoleError).not.toHaveBeenCalled()
        await expect(storage.put(KEY, BODY, { contentType: 'image/png' })).rejects.toMatchObject(STORAGE_ERROR)
    })
})

describe('다시 시도', () => {
    const connectionError = new TypeError('fetch failed')

    test('429, 5xx, 끊긴 연결은 두 번까지 다시 보낸다', async () => {
        answer(429, connectionError, 200)
        await storage.put(KEY, BODY, { contentType: 'image/png' })

        expect(sendRequest).toHaveBeenCalledTimes(3)
        expect(await readRequest(2).text()).toBe('image')
    })

    test('계속 실패하면 마지막 결과를 쓴다', async () => {
        answer(500, 502, 503)
        expect((await storage.get(KEY)).status).toBe(503)

        answer(503, 503, 503)
        await expect(storage.delete(KEY)).rejects.toMatchObject(STORAGE_ERROR)

        answer(connectionError, connectionError, connectionError)
        await expect(storage.get(KEY)).rejects.toMatchObject(STORAGE_ERROR)

        expect(sendRequest).toHaveBeenCalledTimes(9)
        expect(consoleError.mock.calls).toEqual([
            ['[storage] DELETE 요청 실패', 503],
            ['[storage] GET 요청 실패', connectionError],
        ])
    })

    test('시간 제한이 지나면 답이 없는 요청을 끊고 실패한다', async () => {
        sendRequest.mockImplementation(
            Object.assign(
                async (...args: Parameters<typeof fetch>) => {
                    const { signal } = new Request(...args)
                    signal.throwIfAborted()
                    return new Promise<Response>((_resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)))
                },
                { preconnect: fetch.preconnect },
            ),
        )
        const limited = createObjectStorage({
            bucketUrl: 'https://storage.example.test/bucket',
            accessKeyId: 'key-id',
            secretAccessKey: 'secret',
            timeoutMs: 10,
        })

        await expect(limited.delete(KEY)).rejects.toMatchObject(STORAGE_ERROR)
    })

    test('다시 보낼 때 앞 응답의 본문을 끝까지 읽고 닫는 것을 기다리지 않는다', async () => {
        const failed = new Response(new ReadableStream({ start: (controller) => controller.close(), cancel: () => new Promise(() => {}) }), {
            status: 503,
        })
        const cancel = spyOn(failed.body ?? new ReadableStream(), 'cancel').mockImplementation(() => new Promise(() => {}))
        sendRequest.mockResolvedValueOnce(failed)
        answer(200)

        expect((await storage.get(KEY)).status).toBe(200)
        expect([failed.bodyUsed, cancel.mock.calls.length]).toEqual([true, 0])
    })

    test('응답이 시작되면 시간 제한이 지나도 본문을 끊지 않는다', async () => {
        const limited = createObjectStorage({
            bucketUrl: 'https://storage.example.test/bucket',
            accessKeyId: 'key-id',
            secretAccessKey: 'secret',
            timeoutMs: 10,
        })
        answer(200)
        await limited.get(KEY)
        const { signal } = readRequest()
        await Bun.sleep(30)

        expect(signal.aborted).toBe(false)
    })

    test('그 밖의 거절은 다시 보내지 않는다', async () => {
        answer(403)
        await storage.get(KEY)

        expect(sendRequest).toHaveBeenCalledTimes(1)
    })
})

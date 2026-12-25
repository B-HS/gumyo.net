import { afterAll, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test'
import sharp from 'sharp'
import { storeUploadedImage } from '@entities/upload/store-uploaded-image.server'
import type { ImageFileRule } from '@shared/lib/image-file'
import type { ObjectStorage } from '@shared/server/object-storage'

const PNG_BYTES = Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a)
const GIF_BYTES = new TextEncoder().encode('GIF89a')
const TEXT_BYTES = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"/>')
const RULE = { maxBytes: 64, mimeTypes: ['image/jpeg', 'image/png'] } as const satisfies ImageFileRule
const KEY = 'avatar/1.png'

const put = mock<ObjectStorage['put']>()
const get = mock<ObjectStorage['get']>()
const deleteObject = mock<ObjectStorage['delete']>()
const createKey = mock<(mime: string) => string>(() => KEY)
const isRateLimited = mock<() => Promise<boolean>>()
const insertRecord = mock<(object: { key: string; mime: string; size: number }) => Promise<{ id: string }>>()
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const storage = { put, get, delete: deleteObject }

const createFile = (bytes: Uint8Array<ArrayBuffer>, type: string) => new File([bytes], 'image', { type })

const store = (file: File, options: { cacheControl?: string; shouldMatchDeclaredType?: boolean } = {}) =>
    storeUploadedImage({ file, rule: RULE, storage, createKey, isRateLimited, insertRecord, ...options })

beforeEach(() => {
    put.mockReset().mockResolvedValue(undefined)
    deleteObject.mockReset().mockResolvedValue(undefined)
    createKey.mockClear()
    isRateLimited.mockReset().mockResolvedValue(false)
    insertRecord.mockReset().mockResolvedValue({ id: 'row-1' })
    consoleError.mockClear()
})

afterAll(() => consoleError.mockRestore())

describe('저장', () => {
    test('적힌 형식이 아니라 바이트로 판별한 형식으로 저장하고 기록한다', async () => {
        const file = createFile(PNG_BYTES, 'image/jpeg')

        expect(await store(file, { cacheControl: 'public, max-age=31536000, immutable' })).toEqual({ ok: true, row: { id: 'row-1' } })
        expect(createKey.mock.calls).toEqual([['image/png']])
        const [key, body, options] = put.mock.calls[0] ?? []
        expect(key).toBe(KEY)
        expect(new Uint8Array(body ?? new ArrayBuffer(0))).toEqual(PNG_BYTES)
        expect(options).toEqual({ contentType: 'image/png', cacheControl: 'public, max-age=31536000, immutable' })
        expect(insertRecord.mock.calls).toEqual([[{ key: KEY, mime: 'image/png', size: PNG_BYTES.length }]])
    })

    test('적힌 형식까지 맞춰 보아도 내용이 같으면 저장한다', async () => {
        expect(await store(createFile(PNG_BYTES, 'image/png'), { shouldMatchDeclaredType: true })).toEqual({ ok: true, row: { id: 'row-1' } })
    })

    test.each(['image/heic', ''])('적힌 형식을 맞춰 보지 않으면 %p 로 적혀 있어도 내용으로 저장한다', async (type) => {
        expect(await store(createFile(PNG_BYTES, type))).toEqual({ ok: true, row: { id: 'row-1' } })
    })

    test('상한과 같은 크기는 받는다', async () => {
        const bytes = new Uint8Array(RULE.maxBytes)
        bytes.set(PNG_BYTES)

        expect(await store(createFile(bytes, 'image/png'))).toMatchObject({ ok: true })
    })
})

describe('거절', () => {
    test('빈 파일과 큰 파일은 메모리로 읽지 않는다', async () => {
        const empty = createFile(new Uint8Array(), 'image/png')
        const large = createFile(new Uint8Array(RULE.maxBytes + 1), 'image/png')
        const reads = [empty, large].map((file) => spyOn(file, 'arrayBuffer'))

        expect([await store(empty), await store(large)]).toEqual([
            { ok: false, reason: 'EMPTY' },
            { ok: false, reason: 'TOO_LARGE' },
        ])
        reads.forEach((read) => expect(read).not.toHaveBeenCalled())
    })

    test.each([
        { name: '판별할 수 없는 내용', bytes: TEXT_BYTES, type: 'image/png', isStrict: false, reason: 'UNSUPPORTED_TYPE' },
        { name: '받지 않는 형식', bytes: GIF_BYTES, type: 'image/gif', isStrict: false, reason: 'UNSUPPORTED_TYPE' },
        { name: '받지 않는 형식', bytes: GIF_BYTES, type: 'image/gif', isStrict: true, reason: 'UNSUPPORTED_TYPE' },
        { name: '판별할 수 없는 내용', bytes: TEXT_BYTES, type: 'image/png', isStrict: true, reason: 'CONTENT_MISMATCH' },
        { name: '적힌 것과 다른 형식', bytes: PNG_BYTES, type: 'image/jpeg', isStrict: true, reason: 'CONTENT_MISMATCH' },
    ])('$name: 적힌 형식까지 맞춰 보는지 $isStrict 이면 $reason 이다', async ({ bytes, type, isStrict, reason }) => {
        expect(await store(createFile(bytes, type), { shouldMatchDeclaredType: isStrict })).toMatchObject({ ok: false, reason })
        expect(isRateLimited).not.toHaveBeenCalled()
        expect(put).not.toHaveBeenCalled()
    })

    test.each([
        { name: '내용도 다른 svg', bytes: TEXT_BYTES, type: 'image/svg+xml' },
        { name: '내용은 png 인 heic', bytes: PNG_BYTES, type: 'image/heic' },
    ])('$name: 적힌 형식부터 받지 않으면 메모리로 읽지 않고 UNSUPPORTED_TYPE 이다', async ({ bytes, type }) => {
        const file = createFile(bytes, type)
        const read = spyOn(file, 'arrayBuffer')

        expect(await store(file, { shouldMatchDeclaredType: true })).toEqual({ ok: false, reason: 'UNSUPPORTED_TYPE' })
        expect(read).not.toHaveBeenCalled()
        expect(put).not.toHaveBeenCalled()
    })

    test('화소가 상한보다 많으면 횟수를 세기 전에 거절하고 상한과 같으면 받는다', async () => {
        const png = await sharp({ create: { width: 3, height: 2, channels: 3, background: 'white' } })
            .png()
            .toBuffer()
        const file = createFile(new Uint8Array(png), 'image/png')
        const storeWithin = (maxPixels: number) =>
            storeUploadedImage({ file, rule: { ...RULE, maxBytes: file.size, maxPixels }, storage, createKey, isRateLimited, insertRecord })

        expect(await storeWithin(5)).toEqual({ ok: false, reason: 'TOO_MANY_PIXELS' })
        expect(isRateLimited).not.toHaveBeenCalled()
        expect(await storeWithin(6)).toMatchObject({ ok: true })
    })

    test('개수 제한에 걸리면 저장하지 않는다', async () => {
        isRateLimited.mockResolvedValue(true)

        expect(await store(createFile(PNG_BYTES, 'image/png'))).toEqual({ ok: false, reason: 'RATE_LIMITED' })
        expect(put).not.toHaveBeenCalled()
    })

    test('저장소가 실패하면 기록하지 않는다', async () => {
        put.mockRejectedValue(new Error('down'))

        expect(await store(createFile(PNG_BYTES, 'image/png'))).toEqual({ ok: false, reason: 'STORAGE_UNAVAILABLE' })
        expect(insertRecord).not.toHaveBeenCalled()
    })
})

describe('기록 실패', () => {
    const recordError = new Error('insert failed')

    beforeEach(() => {
        insertRecord.mockRejectedValue(recordError)
    })

    test('저장한 파일을 지우고 원래 오류를 던진다', async () => {
        await expect(store(createFile(PNG_BYTES, 'image/png'))).rejects.toBe(recordError)
        expect(deleteObject.mock.calls).toEqual([[KEY]])
        expect(consoleError).not.toHaveBeenCalled()
    })

    test('지우지 못해도 원래 오류를 던지고 남은 파일을 기록한다', async () => {
        const deleteError = new Error('delete failed')
        deleteObject.mockRejectedValue(deleteError)

        await expect(store(createFile(PNG_BYTES, 'image/png'))).rejects.toBe(recordError)
        expect(consoleError.mock.calls).toEqual([[`[upload] 기록하지 못한 파일을 지우지 못했다: ${KEY}`, deleteError]])
    })
})

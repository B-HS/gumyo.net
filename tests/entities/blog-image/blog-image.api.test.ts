import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test'
import { z } from 'zod'
import { type sendToUploadServer, toUploadError, type UploadServerResult } from '@entities/upload/send-to-upload-server'
import { getImageFileIssue, type ImageFileIssue } from '@shared/lib/image-file'
import { setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const send = mock<typeof sendToUploadServer>()

mock.module('@entities/upload/send-to-upload-server', () => ({ sendToUploadServer: send, toUploadError }))

const { deleteBlogImage, fetchBlogImageList, uploadBlogImages } = await import('@entities/blog-image/blog-image.api')
const { BLOG_IMAGE_ERROR_CODE, BLOG_IMAGE_FILE_RULE } = await import('@entities/blog-image/blog-image.schema')

const hub = setUpFakeHub()

const TICKET = { assetId: 'asset-1', s3Key: 'blog/asset-1.webp', uploadToken: 'token' }
const UPLOAD_URL = 'https://upload.test/upload?kind=picture'
const IMAGE_URL = 'https://image.test/asset-1.webp'
const PNG = new File(['image'], 'a.png', { type: 'image/png' })

const uploadOne = async (result: UploadServerResult) => {
    send.mockResolvedValueOnce(result)
    return uploadBlogImages([PNG])
}

beforeEach(() => hub.answer({ ...TICKET, uploadUrl: UPLOAD_URL, expiresAt: 0 }))

afterEach(() => send.mockReset())

describe('올리기', () => {
    test('본문 없이 준비를 요청하고 받은 주소로 파일을 보낸 뒤 번호와 주소를 돌려준다', async () => {
        expect(await uploadOne({ ok: true, url: IMAGE_URL })).toEqual({ uploaded: [{ id: 'asset-1', url: IMAGE_URL }], errors: [] })
        expect(hub.requests).toMatchObject([{ method: 'POST', url: '/api/blog/images/prepare' }])
        expect(hub.requests[0]).not.toHaveProperty('body')
        expect(send.mock.calls).toEqual([[{ uploadUrl: UPLOAD_URL, ticket: TICKET, file: PNG }]])
    })

    test('성공한 응답에 주소가 없으면 실패다', async () => {
        expect(await uploadOne({ ok: true })).toMatchObject({ uploaded: [], errors: [{ code: 'INVALID_RESPONSE' }] })
    })

    test.each<[UploadServerResult, object]>([
        [
            { ok: false, reason: 'network' },
            { code: 'NETWORK', status: 0 },
        ],
        [
            { ok: false, reason: 'invalidResponse' },
            { code: 'INVALID_RESPONSE', status: 500 },
        ],
        [
            { ok: false, reason: 'rejected', status: 401, message: '토큰이 만료됐다' },
            { code: 'UPLOAD_FAILED', status: 401, message: '토큰이 만료됐다' },
        ],
        [
            { ok: false, reason: 'rejected', status: 502 },
            { code: 'UPLOAD_FAILED', status: 502 },
        ],
    ])('업로드 서버의 결과 %p 를 공통 오류로 바꾼다', async (result, error) => {
        expect(await uploadOne(result)).toMatchObject({ uploaded: [], errors: [error] })
    })

    test('로그인이 풀렸으면 준비 단계에서 UNAUTHORIZED 가 온다', async () => {
        hub.reject('UNAUTHORIZED', 401)

        expect(await uploadBlogImages([PNG])).toMatchObject({ uploaded: [], errors: [{ code: 'UNAUTHORIZED', status: 401 }] })
        expect(send).not.toHaveBeenCalled()
    })

    test('일부만 실패하면 성공한 것과 오류를 고른 순서로 함께 돌려준다', async () => {
        send.mockImplementation(async ({ file }) =>
            file.name.startsWith('bad') ? { ok: false, reason: 'rejected', status: 422 } : { ok: true, url: `https://image.test/${file.name}` },
        )
        const files = ['a.png', 'bad.png', 'b.png'].map((name) => new File(['image'], name, { type: 'image/png' }))
        const { uploaded, errors } = await uploadBlogImages(files)

        expect(uploaded.map(({ url }) => url)).toEqual(['https://image.test/a.png', 'https://image.test/b.png'])
        expect(errors).toMatchObject([{ code: 'UPLOAD_FAILED', status: 422 }])
    })
})

describe('목록과 삭제', () => {
    test('목록은 배열만 돌려준다', async () => {
        const image = {
            id: 'asset-1',
            r2Key: TICKET.s3Key,
            url: IMAGE_URL,
            mimeType: 'image/webp',
            sizeBytes: 5,
            width: null,
            height: null,
            createdAt: TIMESTAMP,
        }
        hub.answer({ images: [image] })

        expect(await fetchBlogImageList()).toEqual([image])
        expect(hub.requests).toMatchObject([{ method: 'GET', url: '/api/blog/images' }])
    })

    test('번호를 주소에 맞게 바꿔 지우고 거절되면 던진다', async () => {
        hub.answer({ id: 'a/1' })
        expect(await deleteBlogImage('a/1')).toBeUndefined()
        expect(hub.requests).toMatchObject([{ method: 'DELETE', url: '/api/blog/admin/images/a%2F1' }])

        hub.reject('FORBIDDEN', 403)
        await expect(deleteBlogImage('a/1')).rejects.toMatchObject({ code: 'FORBIDDEN', status: 403 })
    })

    test('쓰는 곳이 있으면 거절되고 force 로만 지운다', async () => {
        hub.reject('BLOG_IMAGE_IN_USE', 409)
        await expect(deleteBlogImage('asset-1', { force: false })).rejects.toMatchObject({ code: BLOG_IMAGE_ERROR_CODE.IN_USE, status: 409 })

        hub.answer({ id: 'asset-1' })
        await deleteBlogImage('asset-1', { force: true })
        expect(hub.requests.map(({ url }) => url)).toEqual(['/api/blog/admin/images/asset-1', '/api/blog/admin/images/asset-1?force=true'])
    })

    test.each(['', '.', '..'])('번호가 %p 이면 요청하지 않는다', async (id) => {
        await expect(deleteBlogImage(id)).rejects.toBeInstanceOf(z.ZodError)
        expect(hub.requests).toEqual([])
    })
})

describe('파일 규칙', () => {
    test.each<[string, ImageFileIssue | null]>([
        ['image/jpeg', null],
        ['image/png', null],
        ['image/webp', null],
        ['image/gif', null],
        ['image/avif', 'unsupportedType'],
        ['image/heic', 'unsupportedType'],
        ['image/svg+xml', 'unsupportedType'],
    ])('%s 파일의 판정은 %p 다', (type, issue) => {
        expect(getImageFileIssue({ size: 1, type }, BLOG_IMAGE_FILE_RULE)).toBe(issue)
    })

    test('10MB 까지 받는다', () => {
        const maxBytes = 10 * 1024 * 1024

        expect(getImageFileIssue({ size: maxBytes, type: 'image/png' }, BLOG_IMAGE_FILE_RULE)).toBeNull()
        expect(getImageFileIssue({ size: maxBytes + 1, type: 'image/png' }, BLOG_IMAGE_FILE_RULE)).toBe('tooLarge')
    })
})

import { afterAll, beforeEach, describe, expect, spyOn, test } from 'bun:test'
import { z } from 'zod'
import { uploadImage } from '@entities/upload/upload.api'

const UPLOADED = { id: 'avatar/1.png', url: '/api/files/avatar/1.png' }
const FILE = new File(['image'], 'a.png', { type: 'image/png' })

const fetchSpy = spyOn(globalThis, 'fetch')
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const answer = (body: unknown, status = 200) => fetchSpy.mockResolvedValueOnce(Response.json(body, { status }))

beforeEach(() => {
    fetchSpy.mockReset()
    consoleError.mockClear()
})

afterAll(() => {
    fetchSpy.mockRestore()
    consoleError.mockRestore()
})

describe('uploadImage', () => {
    test('현재 사이트의 업로드 주소로 파일과 용도를 보내고 본문 형식은 브라우저에 맡긴다', async () => {
        answer({ success: true, data: { ...UPLOADED, size: 5 } })

        expect(await uploadImage(FILE, 'avatar')).toEqual(UPLOADED)
        const [url, init] = fetchSpy.mock.calls[0] ?? []
        const body = init?.body
        if (!(body instanceof FormData)) throw new Error('FormData 를 보내지 않았다')
        expect([url, init?.method, init?.credentials]).toEqual(['/api/uploads', 'POST', 'include'])
        expect(new Headers(init?.headers).has('Content-Type')).toBe(false)
        expect([...body.keys()]).toEqual(['file', 'purpose'])
        expect(body.get('file')).toMatchObject({ name: 'a.png', type: 'image/png' })
        expect(body.get('purpose')).toBe('avatar')
    })

    test('사이트가 넘긴 스키마로 키와 주소를 바로 검사한다', async () => {
        const schema = z.object({ id: z.string().regex(/^avatar\//), url: z.string().startsWith('/api/files/') })
        answer({ success: true, data: UPLOADED })
        expect(await uploadImage(FILE, 'avatar', schema)).toEqual(UPLOADED)

        answer({ success: true, data: { ...UPLOADED, url: 'https://other.test/1.png' } })
        await expect(uploadImage(FILE, 'avatar', schema)).rejects.toMatchObject({ code: 'INVALID_RESPONSE' })
    })

    test('서버가 준 코드와 문구를 그대로 던진다', async () => {
        answer({ success: false, error: { code: 'VALIDATION_ERROR', message: 'validation.uploadTooLarge' } }, 400)

        await expect(uploadImage(FILE, 'post')).rejects.toMatchObject({ code: 'VALIDATION_ERROR', message: 'validation.uploadTooLarge', status: 400 })
    })
})

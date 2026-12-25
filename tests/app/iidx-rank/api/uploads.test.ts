import { afterAll, beforeAll, beforeEach, expect, mock, spyOn, test } from 'bun:test'
import { createFakeStorage } from '@tests/support/iidx-rank/create-fake-storage'
import { FIXED_ENV, setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
const fake = createFakeStorage()
setFixedEnv({ IIDX_DATABASE_URL: url, ...fake.env })

const getSession = mock<() => Promise<{ user: { id: string } } | null>>(async () => null)
mock.module('@entities/iidx-rank/auth/auth.server', () => ({ getSession }))

const { POST } = await import('@app/sites/iidx-rank/api/uploads/route')
const { UploadResponseSchema } = await import('@entities/iidx-rank/file/file.dto')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { uploadedFile } = await import('@shared/iidx-rank/server/db/file-schema')

const ORIGIN = FIXED_ENV.IIDX_BETTER_AUTH_URL
const MEGABYTE = 1024 * 1024
const PNG = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
const AVIF = [0, 0, 0, 0x20, ...new TextEncoder().encode('ftypavif')]
const CREATED_AT = new Date('2026-12-25T00:00:00Z')
spyOn(console, 'error').mockImplementation(() => {})

const createImage = (bytes: number[], size = bytes.length, type = 'image/png') => {
    const body = new Uint8Array(size)
    body.set(bytes)
    return new File([body], 'image', { type })
}
const upload = (file: File | string, purpose = 'board', headers: Record<string, string> = {}) => {
    const body = new FormData()
    body.append('file', file)
    body.append('purpose', purpose)
    return POST(new Request(`${ORIGIN}/api/uploads`, { method: 'POST', headers: { Origin: ORIGIN, ...headers }, body }))
}
const readFailure = async (response: Response) => {
    const body: { error: { code: string } } = await response.json()
    return [response.status, body.error.code]
}

beforeAll(async () => {
    await db.insert(user).values({ id: 'owner', name: 'owner', email: 'owner@example.com', createdAt: CREATED_AT, updatedAt: CREATED_AT })
})
beforeEach(() => {
    getSession.mockResolvedValue({ user: { id: 'owner' } })
    fake.objects.clear()
    fake.state.isDown = false
})
afterAll(() => {
    close()
    fake.close()
})

test('바이트로 읽은 형식으로 저장하고 id 와 url 을 준다', async () => {
    const response = await upload(createImage(PNG, PNG.length, 'image/jpeg'))
    const body: { data: unknown } = await response.json()
    const { id, url: fileUrl } = UploadResponseSchema.parse(body.data)

    expect(response.status).toBe(200)
    expect(id).toMatch(/^board\/.+\.png$/)
    expect(fileUrl).toBe(`/api/files/${id}`)
    expect(fake.objects.get(id)).toMatchObject({ contentType: 'image/png', cacheControl: 'public, max-age=31536000, immutable' })
    expect(await db.select({ key: uploadedFile.key, ownerId: uploadedFile.ownerId }).from(uploadedFile)).toEqual([{ key: id, ownerId: 'owner' }])
})

test.each<[string, File | string, string, number, string]>([
    ['avif', createImage(AVIF), 'board', 415, 'UNSUPPORTED_MEDIA_TYPE'],
    ['내용이 그림이 아닌 파일', createImage([0x3c, 0x73, 0x76, 0x67]), 'board', 415, 'UNSUPPORTED_MEDIA_TYPE'],
    ['빈 파일', createImage([]), 'board', 415, 'UNSUPPORTED_MEDIA_TYPE'],
    ['2MB 를 넘는 프로필 사진', createImage(PNG, 2 * MEGABYTE + 1), 'avatar', 413, 'PAYLOAD_TOO_LARGE'],
    ['4MB 를 넘는 본문 그림', createImage(PNG, 4 * MEGABYTE + 1), 'board', 413, 'PAYLOAD_TOO_LARGE'],
    ['모르는 용도', createImage(PNG), 'other', 400, 'VALIDATION_ERROR'],
    ['파일이 아닌 값', 'text', 'board', 400, 'VALIDATION_ERROR'],
])('%s 은 저장하지 않는다', async (_name, file, purpose, status, code) => {
    expect(await readFailure(await upload(file, purpose))).toEqual([status, code])
    expect(fake.objects.size).toBe(0)
})

test('본문이 상한보다 크다고 적혀 있거나 multipart 가 아니면 읽지 않고 거절한다', async () => {
    const send = (headers: Record<string, string>) =>
        POST(new Request(`${ORIGIN}/api/uploads`, { method: 'POST', headers: { Origin: ORIGIN, ...headers }, body: '{}' }))

    expect(await readFailure(await send({ 'Content-Length': String(5 * MEGABYTE) }))).toEqual([413, 'PAYLOAD_TOO_LARGE'])
    expect(await readFailure(await send({ 'Content-Type': 'application/json' }))).toEqual([415, 'UNSUPPORTED_MEDIA_TYPE'])
})

test('다른 출처와 비로그인은 저장하지 않는다', async () => {
    expect(await readFailure(await upload(createImage(PNG), 'board', { Origin: 'https://evil.example' }))).toEqual([403, 'ORIGIN_NOT_ALLOWED'])
    getSession.mockResolvedValue(null)
    expect(await readFailure(await upload(createImage(PNG)))).toEqual([401, 'AUTH_REQUIRED'])
    expect(fake.objects.size).toBe(0)
})

test('저장소가 실패하면 503, 세션을 읽지 못하면 500 이다', async () => {
    fake.state.isDown = true
    expect(await readFailure(await upload(createImage(PNG)))).toEqual([503, 'FILE_STORAGE_UNAVAILABLE'])
    getSession.mockRejectedValue(new Error('database is down'))
    expect(await readFailure(await upload(createImage(PNG)))).toEqual([500, 'INTERNAL_ERROR'])
})

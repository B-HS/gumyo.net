import { afterAll, beforeAll, beforeEach, expect, spyOn, test } from 'bun:test'
import { createFakeStorage } from '@tests/support/iidx-rank/create-fake-storage'
import { setFixedEnv } from '@tests/support/iidx-rank/fixed-env'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createTestDb } = await import('@tests/support/iidx-rank/create-test-db')
const { db, url, close } = await createTestDb()
const fake = createFakeStorage()
setFixedEnv({ IIDX_DATABASE_URL: url, ...fake.env })

const { deleteUploadedFile, isOwnedFile, saveUploadedImage } = await import('@entities/iidx-rank/file/file.server')
const { getIidxStorage } = await import('@shared/iidx-rank/server/storage')
const { user } = await import('@shared/iidx-rank/server/db/auth-schema')
const { uploadedFile } = await import('@shared/iidx-rank/server/db/file-schema')

const CREATED_AT = new Date('2026-12-25T00:00:00Z')
const HOUR_MS = 60 * 60 * 1000
const RATE_LIMIT = 30
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00])
const consoleError = spyOn(console, 'error').mockImplementation(() => {})

const save = async (userId = 'owner') => {
    const storage = getIidxStorage()
    if (storage === null) throw new Error('storage is not configured')
    return saveUploadedImage({ userId, purpose: 'avatar', file: new File([PNG], 'a.png'), storage })
}
const saveKey = async () => {
    const result = await save()
    if (!result.ok) throw new Error(result.reason)
    return result.row.id
}

beforeAll(async () => {
    await db
        .insert(user)
        .values(['owner', 'other'].map((id) => ({ id, name: id, email: `${id}@example.com`, createdAt: CREATED_AT, updatedAt: CREATED_AT })))
})
beforeEach(async () => {
    await db.delete(uploadedFile)
    fake.objects.clear()
    fake.state.isDown = false
    consoleError.mockClear()
})
afterAll(() => {
    close()
    fake.close()
})

test('올린 사람과 용도가 맞을 때만 자기 파일이다', async () => {
    const key = await saveKey()

    expect(await isOwnedFile('owner', key, 'avatar')).toBe(true)
    expect(await isOwnedFile('owner', key, 'board')).toBe(false)
    expect(await isOwnedFile('other', key, 'avatar')).toBe(false)
    expect(await isOwnedFile('owner', '../secret', 'avatar')).toBe(false)
})

test('한 시간에 30개를 올리면 막고 한 시간이 지난 것은 세지 않는다', async () => {
    const insertFiles = (createdAt: Date) =>
        db.insert(uploadedFile).values(
            Array.from({ length: RATE_LIMIT }, () => ({
                key: crypto.randomUUID(),
                ownerId: 'owner',
                purpose: 'avatar' as const,
                contentType: 'image/png',
                size: 1,
                createdAt: createdAt.toISOString(),
            })),
        )
    await insertFiles(new Date(Date.now() - HOUR_MS - 1000))
    expect((await save()).ok).toBe(true)

    await insertFiles(new Date())
    expect(await save()).toEqual({ ok: false, reason: 'RATE_LIMITED' })
    expect((await save('other')).ok).toBe(true)
})

test('기록에 실패하면 올린 파일을 지운다', async () => {
    await expect(save('missing')).rejects.toThrow()
    expect(fake.objects.size).toBe(0)
})

test('자기 파일만 지우고 저장소가 실패하면 기록을 남긴다', async () => {
    const key = await saveKey()

    expect(await deleteUploadedFile('other', key)).toBe('NOT_FOUND')
    fake.state.isDown = true
    expect(await deleteUploadedFile('owner', key)).toBe('STORAGE_UNAVAILABLE')
    expect(await isOwnedFile('owner', key, 'avatar')).toBe(true)

    fake.state.isDown = false
    expect(await deleteUploadedFile('owner', key)).toBe('DELETED')
    expect(await isOwnedFile('owner', key, 'avatar')).toBe(false)
    expect(fake.objects.size).toBe(0)
})

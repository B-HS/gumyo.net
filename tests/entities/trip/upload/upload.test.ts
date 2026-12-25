import { beforeEach, describe, expect, mock, test } from 'bun:test'
import { drizzle } from 'drizzle-orm/mysql-proxy'
import sharp from 'sharp'
import { IMAGE_FILE_ISSUE_MESSAGE, UPLOAD_FAILURE } from '@entities/trip/upload/upload-issue'
import type { ObjectStorage } from '@shared/server/object-storage'
import { UPLOAD_HOURLY_LIMIT, UPLOAD_KINDS, UPLOAD_RULE } from '@shared/trip/constants/upload'
import en from '@shared/trip/messages/en.json'
import ja from '@shared/trip/messages/ja.json'
import ko from '@shared/trip/messages/ko.json'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const ORIGIN = 'https://trip.test'
const FILE_ORIGIN = 'https://files.test'
const USER_ID = 'user-1'
const IHDR = { typeOffset: 12, widthOffset: 16, heightOffset: 20, crcOffset: 29 }

const store = { uploadCount: 0, inserts: [] as unknown[][] }
const db = drizzle(async (sql, params) => {
    if (sql.startsWith('select')) return { rows: [[store.uploadCount]] }
    store.inserts.push(params)
    return { rows: [{ affectedRows: 1 }] }
})
const getServerSession = mock<() => Promise<{ user: { id: string } } | null>>()
const put = mock<ObjectStorage['put']>()
const getTripStorage = mock<() => Pick<ObjectStorage, 'put'> | null>()

void mock.module('@shared/trip/server/env', () => ({ getEnv: () => ({ BETTER_AUTH_URL: ORIGIN }) }))
void mock.module('@shared/trip/server/db/client', () => ({ getDb: () => db }))
void mock.module('@shared/trip/server/storage', () => ({ getTripStorage, toPublicUrl: (key: string) => `${FILE_ORIGIN}/${key}` }))
void mock.module('@entities/trip/auth/session.server', () => ({ getServerSession }))

const { POST } = await import('@app/sites/trip/api/uploads/route')

const createImage = (format: 'jpeg' | 'png' | 'webp' | 'gif' | 'avif') =>
    sharp({ create: { width: 2, height: 2, channels: 3, background: 'white' } })
        .toFormat(format)
        .toBuffer()

const createHeaderOnlyPng = async (width: number, height: number) => {
    const png = await createImage('png')
    png.writeUInt32BE(width, IHDR.widthOffset)
    png.writeUInt32BE(height, IHDR.heightOffset)
    png.writeUInt32BE(Bun.hash.crc32(png.subarray(IHDR.typeOffset, IHDR.crcOffset)), IHDR.crcOffset)
    return png
}

const createFileName = (type: string) => `image.${type.replace(/^image\/|\+xml$/g, '')}`

const createForm = (bytes: Uint8Array, type = 'image/png', purpose = 'avatar') => {
    const form = new FormData()
    form.append('file', new File([new Uint8Array(bytes)], createFileName(type), { type }))
    form.append('purpose', purpose)
    return form
}

const upload = async (body: BodyInit, headers: HeadersInit = { origin: ORIGIN }) => {
    const response = await POST(new Request(`${ORIGIN}/api/uploads`, { method: 'POST', headers, body }), {})
    return { status: response.status, body: await response.json() }
}

beforeEach(() => {
    store.uploadCount = 0
    store.inserts = []
    getServerSession.mockReset().mockResolvedValue({ user: { id: USER_ID } })
    put.mockReset().mockResolvedValue(undefined)
    getTripStorage.mockReset().mockReturnValue({ put })
})

describe('올리기', () => {
    test.each([
        ['jpeg', 'jpg'],
        ['png', 'png'],
        ['webp', 'webp'],
        ['gif', 'gif'],
        ['avif', 'avif'],
    ] as const)('%s 를 종류와 연도가 든 키로 저장하고 올린 사람과 함께 기록한다', async (format, extension) => {
        const { status, body } = await upload(createForm(await createImage(format), `image/${format}`, 'booking'))
        const key = put.mock.calls[0]?.[0]

        expect(key).toMatch(new RegExp(`^uploads/booking/\\d{4}/[\\da-f-]{36}\\.${extension}$`))
        expect([status, body]).toEqual([200, { success: true, data: { id: expect.any(String), url: `${FILE_ORIGIN}/${key}` } }])
        expect(store.inserts[0]).toEqual(expect.arrayContaining([body.data.id, USER_ID, 'booking', key, `image/${format}`]))
    })

    test.each(UPLOAD_KINDS)('%s 용도를 받는다', async (kind) => {
        expect((await upload(createForm(await createImage('png'), 'image/png', kind))).status).toBe(200)
    })
})

describe('거절', () => {
    test('로그인하지 않았거나 다른 출처에서 보내면 저장하지 않는다', async () => {
        const form = createForm(await createImage('png'))
        expect((await upload(form, { origin: 'https://other.test' })).status).toBe(403)

        getServerSession.mockResolvedValue(null)
        expect(await upload(form)).toMatchObject({ status: 401, body: { error: { message: 'error.unauthorized' } } })
        expect(put).not.toHaveBeenCalled()
    })

    test('저장소가 설정되지 않았으면 503 이다', async () => {
        getTripStorage.mockReturnValue(null)

        expect(await upload(createForm(await createImage('png')))).toMatchObject({
            status: 503,
            body: { error: { code: 'UPLOAD_NOT_CONFIGURED', message: 'error.uploadNotConfigured' } },
        })
    })

    test('파일은 작아도 펼친 화소가 상한을 넘으면 거절하고 상한까지는 받는다', async () => {
        const large = await createHeaderOnlyPng(30_000, 30_000)
        expect(large.byteLength).toBeLessThan(1024)

        expect(await upload(createForm(large))).toMatchObject({ status: 400, body: { error: { message: 'validation.uploadTooManyPixels' } } })
        expect(put).not.toHaveBeenCalled()
        expect((await upload(createForm(await createHeaderOnlyPng(10_000, 5_000)))).status).toBe(200)
    })

    test(`한 시간에 ${UPLOAD_HOURLY_LIMIT}개까지 받는다`, async () => {
        const image = await createImage('png')
        store.uploadCount = UPLOAD_HOURLY_LIMIT - 1
        expect((await upload(createForm(image))).status).toBe(200)

        store.uploadCount = UPLOAD_HOURLY_LIMIT
        expect(await upload(createForm(image))).toMatchObject({ status: 429, body: { error: { message: 'error.uploadRateLimited' } } })
        expect(put).toHaveBeenCalledTimes(1)
    })

    test.each([
        ['빈 파일', new Uint8Array(), 'image/png', 'avatar', 'validation.uploadEmpty'],
        ['3MB 를 넘는 파일', new Uint8Array(UPLOAD_RULE.maxBytes + 1), 'image/png', 'avatar', 'validation.uploadTooLarge'],
        ['받지 않는 형식', new TextEncoder().encode('<svg/>'), 'image/svg+xml', 'avatar', 'validation.uploadUnsupportedType'],
        ['내용이 다른 파일', new TextEncoder().encode('<svg/>'), 'image/png', 'avatar', 'validation.uploadContentMismatch'],
        ['모르는 용도', new Uint8Array(1), 'image/png', 'other', 'error.invalidInput'],
    ])('%s: 이유에 맞는 문구를 준다', async (_name, bytes, type, purpose, message) => {
        expect(await upload(createForm(bytes, type, purpose))).toMatchObject({ status: 400, body: { error: { code: 'VALIDATION_ERROR', message } } })
    })

    test('파일이 없거나 양식이 아니면 400 이다', async () => {
        const form = new FormData()
        form.append('purpose', 'avatar')

        expect(await upload(form)).toMatchObject({ status: 400, body: { error: { message: 'validation.uploadEmpty' } } })
        expect(await upload('{}')).toMatchObject({ status: 400, body: { error: { message: 'error.invalidInput' } } })
    })

    test('저장소가 실패하면 503 이고 기록하지 않는다', async () => {
        put.mockRejectedValue(new Error('down'))

        expect(await upload(createForm(await createImage('png')))).toMatchObject({
            status: 503,
            body: { error: { message: 'error.fileStorageUnavailable' } },
        })
        expect(store.inserts).toEqual([])
    })
})

test('거절 이유마다 세 언어의 문구가 있다', () => {
    const keys = [...Object.values(IMAGE_FILE_ISSUE_MESSAGE), ...Object.values(UPLOAD_FAILURE).map(({ message }) => message)]
    for (const messages of [ko, en, ja]) for (const key of keys) expect(messages).toHaveProperty(key, expect.any(String))
})

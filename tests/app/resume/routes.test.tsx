import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import * as nextServer from 'next/server'
import { createWebResume } from '@tests/support/create-web-resume'
import { setUpFakeHub, TIMESTAMP } from '@tests/support/fake-hub'

const connection = mock(async () => {})

mock.module('next/server', () => ({ ...nextServer, connection }))

const { GET: getRoot } = await import('@app/sites/resume/route')
const { default: sitemap } = await import('@app/sites/resume/sitemap')

const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20
const LANGUAGES = {
    'ko': 'https://resume.gumyo.net/ko',
    'ja': 'https://resume.gumyo.net/jp',
    'en': 'https://resume.gumyo.net/en',
    'x-default': 'https://resume.gumyo.net/ko',
}

const hub = setUpFakeHub()

const catchError = (run: () => unknown) => {
    try {
        return run()
    } catch (error) {
        return error
    }
}

const readOgImage = async (lang: string) => {
    const { GET: getOgImage } = await import('@app/sites/resume/og/[lang]/route')
    const response = await getOgImage(new Request(`https://resume.gumyo.net/og/${lang}`), { params: Promise.resolve({ lang }) })
    return { response, png: Buffer.from(await response.arrayBuffer()) }
}

afterEach(() => {
    mock.restore()
})

test('첫 주소는 /ko 로 영구 이동한다', () => {
    expect(catchError(getRoot)).toMatchObject({ digest: 'NEXT_REDIRECT;replace;/ko;308;' })
})

describe('sitemap', () => {
    test('요청을 받은 뒤에 읽고 세 언어의 주소와 수정 시각을 낸다', async () => {
        hub.answer({ webResume: createWebResume(), updatedAt: TIMESTAMP })
        connection.mockImplementationOnce(async () => {
            expect(hub.requests).toEqual([])
        })

        const entries = await sitemap()

        expect(connection).toHaveBeenCalledTimes(1)
        expect(entries.map(({ url }) => url).toSorted()).toEqual([LANGUAGES.en, LANGUAGES.ja, LANGUAGES.ko])
        entries.forEach((entry) => {
            expect(entry).toEqual({ url: entry.url, lastModified: TIMESTAMP, alternates: { languages: LANGUAGES } })
        })
    })

    test('hub 가 답하지 않으면 기록을 남기고 수정 시각 없이 주소를 낸다', async () => {
        const logError = spyOn(console, 'error').mockImplementation(() => {})
        hub.disconnect()

        const entries = await sitemap()

        expect(entries).toHaveLength(3)
        entries.forEach((entry) => {
            expect(entry).not.toHaveProperty('lastModified')
        })
        expect(logError).toHaveBeenCalledWith('[hub] GET /api/resume/public/web 의 답을 받지 못했다: NETWORK (0): ECONNREFUSED')
    })
})

describe('공유 그림', () => {
    test('언어마다 1200 x 630 png 를 그린다', async () => {
        const images = await Promise.all(['ko', 'en', 'jp'].map(readOgImage))

        images.forEach(({ response, png }) => {
            expect(response.status).toBe(200)
            expect(response.headers.get('content-type')).toBe('image/png')
            expect([png.readUInt32BE(PNG_WIDTH_OFFSET), png.readUInt32BE(PNG_HEIGHT_OFFSET)]).toEqual([1200, 630])
        })
        expect(new Set(images.map(({ png }) => png.toString('base64'))).size).toBe(3)
    })

    test('모르는 언어는 ko 그림을 그린다', async () => {
        const [korean, unknown] = await Promise.all(['ko', 'xx'].map(readOgImage))

        expect(unknown?.png.equals(korean?.png ?? Buffer.alloc(0))).toBe(true)
    })
})

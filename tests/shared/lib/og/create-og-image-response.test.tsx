import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { createOgImageResponse } = await import('@shared/lib/og/create-og-image-response')
const { OG_FONTS } = await import('@shared/lib/og/og-fonts')
const { OG_IMAGE_SIZE, OG_IMAGE_VARIANTS } = await import('@shared/lib/og/og-image-size.constant')
const { OG_THEME } = await import('@shared/lib/og/og-theme.constant')

const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20
const SMALL_SIZE = { width: 200, height: 100 }

const originalFetch = globalThis.fetch

const drawText = (text: string) =>
    createOgImageResponse(
        <div style={{ display: 'flex', fontFamily: OG_THEME.FONT_FAMILY.SANS, fontSize: 48, color: OG_THEME.COLOR.FOREGROUND }}>{text}</div>,
        { size: SMALL_SIZE },
    )

const readPng = async (response: Response) => Buffer.from(await response.arrayBuffer())

const readSize = (png: Buffer) => ({ width: png.readUInt32BE(PNG_WIDTH_OFFSET), height: png.readUInt32BE(PNG_HEIGHT_OFFSET) })

const blockExternalFetch = () => {
    const requests: string[] = []
    const blockedFetch = async (...[input, init]: Parameters<typeof fetch>) => {
        const url = input instanceof Request ? input.url : input.toString()
        if (url.startsWith('data:')) return originalFetch(input, init)
        requests.push(url)
        throw new Error('외부 접속 차단')
    }
    globalThis.fetch = Object.assign(blockedFetch, { preconnect: originalFetch.preconnect })
    return requests
}

afterEach(() => {
    globalThis.fetch = originalFetch
    mock.restore()
})

describe('응답', () => {
    test('크기와 캐시 머리글을 주지 않으면 1200 x 630 과 기본값을 쓴다', async () => {
        const response = createOgImageResponse(<div style={{ display: 'flex' }}>og</div>)

        expect(response.status).toBe(200)
        expect(response.headers.get('content-type')).toBe('image/png')
        expect(response.headers.get('cache-control')).toBe('public, s-maxage=3600, stale-while-revalidate=86400')
        expect(readSize(await readPng(response))).toEqual({ width: 1200, height: 630 })
    })

    test('넘긴 크기와 캐시 머리글을 쓴다', async () => {
        const cacheControl = 'public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400'
        const response = createOgImageResponse(<div style={{ display: 'flex' }}>og</div>, { size: SMALL_SIZE, cacheControl })

        expect(response.headers.get('cache-control')).toBe(cacheControl)
        expect(readSize(await readPng(response))).toEqual(SMALL_SIZE)
    })
})

describe('글꼴', () => {
    test('부분 글꼴, 고정폭 글꼴, 전체 글꼴을 굵기 600 으로 읽는다', () => {
        expect(OG_FONTS.map(({ name, weight }) => ({ name, weight }))).toEqual([
            { name: 'Pretendard', weight: 600 },
            { name: 'JetBrains Mono', weight: 600 },
            { name: 'Pretendard Full', weight: 600 },
        ])
        expect(OG_FONTS.every(({ data }) => data.byteLength > 0)).toBe(true)
    })

    test('부분 글꼴에 없는 한글도 외부 접속 없이 그린다', async () => {
        const requests = blockExternalFetch()
        const [blank, rareHangul] = [await readPng(drawText(' ')), await readPng(drawText('뷁'))]

        expect(requests).toEqual([])
        expect(rareHangul.equals(blank)).toBe(false)
    })

    test('외부에서 글꼴을 받지 못해도 한자가 든 그림이 나온다', async () => {
        const requests = blockExternalFetch()
        spyOn(console, 'error').mockImplementation(() => {})

        expect(readSize(await readPng(drawText('京都 여행')))).toEqual(SMALL_SIZE)
        expect(requests.length).toBeGreaterThan(0)
    })
})

test('크기 표의 폭은 모두 같고 종류마다 하나씩 있다', () => {
    expect(OG_IMAGE_VARIANTS.map((variant) => OG_IMAGE_SIZE[variant])).toEqual([
        { width: 1200, height: 630 },
        { width: 1200, height: 675 },
        { width: 1200, height: 900 },
        { width: 1200, height: 1200 },
    ])
})

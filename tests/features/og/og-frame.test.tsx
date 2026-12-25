import { afterEach, describe, expect, mock, spyOn, test } from 'bun:test'
import { withoutDom } from '@tests/support/without-dom'

await withoutDom()

const { renderToStaticMarkup } = await import('react-dom/server')
const { OgFact } = await import('@features/og/og-fact')
const { OgFrame } = await import('@features/og/og-frame')
const { OG_FRAME_LAYOUT } = await import('@features/og/og-frame-layout.constant')
const { createOgImageResponse } = await import('@shared/lib/og/create-og-image-response')
const { OG_IMAGE_SIZE, OG_IMAGE_VARIANTS } = await import('@shared/lib/og/og-image-size.constant')

const PNG_WIDTH_OFFSET = 16
const PNG_HEIGHT_OFFSET = 20

const originalFetch = globalThis.fetch

const blockExternalFetch = () => {
    const blockedFetch = async (...[input, init]: Parameters<typeof fetch>) => {
        const url = input instanceof Request ? input.url : input.toString()
        if (url.startsWith('data:')) return originalFetch(input, init)
        throw new Error('외부 접속 차단')
    }
    globalThis.fetch = Object.assign(blockedFetch, { preconnect: originalFetch.preconnect })
    spyOn(console, 'error').mockImplementation(() => {})
}

const createFrame = (variant: keyof typeof OG_FRAME_LAYOUT, title: string, excerpt: string) => (
    <OgFrame
        brand='SAMPLE'
        size={OG_IMAGE_SIZE[variant]}
        layout={OG_FRAME_LAYOUT[variant]}
        eyebrow='京都'
        kind='TRIP'
        title={title}
        excerpt={excerpt}
        facts={[
            <OgFact key='period' label='PERIOD' isFirst>
                2026.12.25
            </OgFact>,
            <OgFact key='site' label='SITE' width={300}>
                example.com
            </OgFact>,
        ]}
    />
)

afterEach(() => {
    globalThis.fetch = originalFetch
    mock.restore()
})

describe('OgFrame', () => {
    test.each(OG_IMAGE_VARIANTS)('%s: 글꼴에 없는 한자가 있어도 정한 크기의 그림이 나온다', async (variant) => {
        blockExternalFetch()
        const response = createOgImageResponse(createFrame(variant, '京都と大阪をめぐる旅', ''), { size: OG_IMAGE_SIZE[variant] })
        const png = Buffer.from(await response.arrayBuffer())

        expect({ width: png.readUInt32BE(PNG_WIDTH_OFFSET), height: png.readUInt32BE(PNG_HEIGHT_OFFSET) }).toEqual(OG_IMAGE_SIZE[variant])
    })

    test('넘긴 사이트 이름과 정보 칸을 그린다', () => {
        const markup = renderToStaticMarkup(createFrame('card', '제목', '요약'))

        expect(['SAMPLE', 'PERIOD', '2026.12.25', 'example.com', '요약'].filter((text) => !markup.includes(text))).toEqual([])
    })

    test('요약이 없으면 제목이 아래쪽에 붙는다', () => {
        expect(renderToStaticMarkup(createFrame('card', '제목', ''))).toContain('justify-content:flex-end')
        expect(renderToStaticMarkup(createFrame('card', '제목', '요약'))).toContain('justify-content:space-between')
    })

    test('정보 칸의 값 크기를 바꾼다', () => {
        const markup = renderToStaticMarkup(
            <OgFact label='SITE' valueFontSize={13}>
                example.com
            </OgFact>,
        )

        expect(markup).toContain('font-size:13px')
    })
})

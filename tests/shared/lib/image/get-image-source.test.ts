import { describe, expect, test } from 'bun:test'
import { getImageSource } from '@shared/lib/image/get-image-source'

delete process.env.IMAGE_DEV_ORIGIN

const ALLOWED_SRC = 'https://blogimg.gumyo.net/a.png'
const OTHER_SRC = 'https://images.example.test/a.png'

const readWidth = (src: string | undefined) => new URL(src ?? '', 'http://localhost').searchParams.get('w')

describe('최적화하지 않는 주소', () => {
    test.each([OTHER_SRC, 'http://localhost:9999/a.png', `${ALLOWED_SRC}?w=1`, 'data:image/png;base64,AAAA'])(
        '%s 는 원본 주소와 지연 로딩을 돌려준다',
        (src) => {
            expect(getImageSource(src, { sizes: '96px', width: 100, height: 50 })).toEqual({ src, loading: 'lazy', decoding: 'async' })
        },
    )
})

describe('허용한 호스트의 주소', () => {
    test('크기를 모르면 sizes 에 맞는 폭 목록을 만든다', () => {
        const source = getImageSource(ALLOWED_SRC, { sizes: '(min-width: 640px) 96px, 33vw' })

        expect(source).toMatchObject({ sizes: '(min-width: 640px) 96px, 33vw', loading: 'lazy', decoding: 'async' })
        expect(source.src).toStartWith('/_next/image?url=https%3A%2F%2Fblogimg.gumyo.net%2Fa.png')
        expect(source.srcSet).toMatch(/ \d+w(?:,|$)/)
    })

    test('폭과 높이가 모두 있으면 그 폭의 주소를 만든다', () => {
        const source = getImageSource(ALLOWED_SRC, { width: 1920, height: 1080 })

        expect(readWidth(source.src)).toBe('3840')
        expect(source.srcSet).toMatch(/ 1x, .+ 2x$/)
        expect(source.sizes).toBeUndefined()
    })

    test('한쪽만 있으면 크기를 모르는 것으로 본다', () => {
        expect(getImageSource(ALLOWED_SRC, { width: 300, sizes: '300px' })).toEqual(getImageSource(ALLOWED_SRC, { sizes: '300px' }))
    })
})

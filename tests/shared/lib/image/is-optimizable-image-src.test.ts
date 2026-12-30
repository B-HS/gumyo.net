import { expect, test } from 'bun:test'
import { isOptimizableImageSrc } from '@shared/lib/image/is-optimizable-image-src'

process.env.IMAGE_DEV_ORIGIN = 'http://localhost:9999/'

test.each([
    ['https://blogimg.gumyo.net/a.png', true],
    ['https://files.gumyo.net/files/a.webp', true],
    ['HTTPS://BLOGIMG.GUMYO.NET/a.png', true],
    ['http://localhost:9999/images/a.png', true],
    ['https://blogimg.gumyo.net/a.png?w=1', false],
    ['http://localhost:9999/images/a.png?w=1', false],
    ['http://blogimg.gumyo.net/a.png', false],
    ['https://blogimg.gumyo.net.example.test/a.png', false],
    ['https://localhost:9999/images/a.png', false],
    ['http://localhost:3000/images/a.png', false],
    ['/images/a.png', false],
    ['data:image/png;base64,AAAA', false],
    ['', false],
])('%s 의 최적화 여부는 %p 다', (src, expected) => {
    expect(isOptimizableImageSrc(src)).toBe(expected)
})

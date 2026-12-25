import { expect, test } from 'bun:test'
import { createBodyImageSizes } from '@features/markdown/markdown-image-sizes'

test.each([
    [undefined, '(min-width: 1024px) calc(100vw - 344px), (min-width: 640px) calc(100vw - 48px), calc(100vw - 32px)'],
    [300, '(min-width: 332px) 300px, calc(100vw - 32px)'],
])('폭이 %p 인 그림의 sizes', (displayWidth, expected) => {
    expect(createBodyImageSizes(displayWidth)).toBe(expected)
})

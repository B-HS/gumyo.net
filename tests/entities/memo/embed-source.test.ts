import { describe, expect, test } from 'bun:test'
import { createEmbedSource } from '@entities/memo/body/embed-source'
import { EMBED_ORIGINS } from '@shared/constants/embed-origins'

const CASES = [
    ['https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=90', 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?start=90'],
    ['https://youtube.com/shorts/abc_-123', 'https://www.youtube-nocookie.com/embed/abc_-123'],
    ['https://www.youtube.com/playlist?list=PL12', 'https://www.youtube-nocookie.com/embed/videoseries?list=PL12'],
    ['https://vimeo.com/76979871/ab12cd', 'https://player.vimeo.com/video/76979871?h=ab12cd&dnt=1'],
    [
        'https://www.google.com/maps/place/Seoul+City+Hall/@37.5662,126.9779,17z',
        'https://www.google.com/maps?q=Seoul+City+Hall&ll=37.5662%2C126.9779&z=17&output=embed',
    ],
    ['https://www.google.com/maps?q=37.5,127', 'https://www.google.com/maps?q=37.5%2C127&output=embed'],
    ['https://open.spotify.com/intl-ko/track/4uLU6hMCjMI75M1A2tKUQC', 'https://open.spotify.com/embed/track/4uLU6hMCjMI75M1A2tKUQC'],
    ['https://codepen.io/team/pen/abcDEF', 'https://codepen.io/team/embed/abcDEF?default-tab=result'],
    [
        'https://www.figma.com/design/AbC123/Name',
        'https://www.figma.com/embed?embed_host=gumyo&url=https%3A%2F%2Fwww.figma.com%2Fdesign%2FAbC123%2FName',
    ],
] as const

describe('createEmbedSource', () => {
    test.each(CASES)('%s 를 펼친다', (address, src) => {
        expect(createEmbedSource(address)?.src).toBe(src)
        expect(EMBED_ORIGINS.some((origin) => src.startsWith(`${origin}/`))).toBe(true)
    })

    test.each([
        'https://example.com/watch?v=dQw4w9WgXcQ',
        'https://youtube.com.example.com/watch?v=dQw4w9WgXcQ',
        'https://www.youtube.com/watch',
        'https://www.youtube.com/watch?v=a"onload=b',
        'https://www.google.com/search?q=a',
        'javascript:alert(1)',
        'youtube',
    ])('%s 는 펼치지 않는다', (address) => {
        expect(createEmbedSource(address)).toBeNull()
    })
})

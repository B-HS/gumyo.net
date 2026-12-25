import { describe, expect, test } from 'bun:test'
import { getBadgeImagePath, getBadgeImageUrl } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'

const BADGE: Badge = {
    id: 'one',
    text: 'TypeScript',
    icon: 'ts',
    iconUrl: '',
    iconSize: 28,
    font: 'JetBrains Mono',
    googleFont: '',
    fontSize: 32,
    fontWeight: 600,
    color: '#ffffff',
    backgroundColor: '#007aff',
    width: 250,
    height: 50,
    corner: 'rounded',
    tailwind: 'gap-2 tracking-tighter',
    css: '',
}

const readQuery = (changes: Partial<Badge>) => new URL(getBadgeImageUrl({ ...BADGE, ...changes }, 'svg')).searchParams

describe('getBadgeImagePath', () => {
    test('SVG 와 PNG 배율마다 주소가 다르다', () => {
        const query =
            'width=250&height=50&text=TypeScript&font=JetBrains+Mono&fontSize=32&fontWeight=600&color=%23ffffff&backgroundColor=%23007aff&icon=ts&iconSize=28&tailwind=rounded+gap-2+tracking-tighter'

        expect(getBadgeImagePath(BADGE, 'svg')).toBe(`/api/image.svg?${query}`)
        expect(getBadgeImagePath(BADGE, 'png-1')).toBe(`/api/image?${query}`)
        expect(getBadgeImagePath(BADGE, 'png-2')).toBe(`/api/image?${query}&scale=2`)
        expect(getBadgeImagePath(BADGE, 'png-3')).toBe(`/api/image?${query}&scale=3`)
        expect(getBadgeImageUrl(BADGE, 'svg')).toBe(`https://badge.hyns.dev/api/image.svg?${query}`)
    })

    test.each([
        ['square', 'gap-2 tracking-tighter'],
        ['rounded', 'rounded gap-2 tracking-tighter'],
        ['pill', 'rounded-full gap-2 tracking-tighter'],
    ] as const)('모서리가 %s 여도 간격과 자간이 남는다', (corner, tailwind) => {
        expect(readQuery({ corner }).get('tailwind')).toBe(tailwind)
    })

    test('자동이거나 빈 값은 뺀다', () => {
        const query = readQuery({ icon: '', iconSize: null, fontSize: null, corner: 'square', tailwind: '' })

        expect([...query.keys()]).toEqual(['width', 'height', 'text', 'font', 'fontWeight', 'color', 'backgroundColor'])
    })

    test('아이콘 주소와 Google 글꼴이 있으면 목록의 값을 대신한다', () => {
        const iconUrl = 'https://example.com/icon.svg?a=1&b=2'
        const query = readQuery({ iconUrl, googleFont: 'Open Sans', css: '{"opacity":0.9}' })

        expect(query.get('iconUrl')).toBe(iconUrl)
        expect(query.has('icon')).toBe(false)
        expect(query.get('font')).toBe('Open Sans')
        expect(query.get('css')).toBe('{"opacity":0.9}')
    })

    test('Markdown 을 끊는 글자를 인코딩한다', () => {
        const text = 'a](b) & "c"'

        expect(getBadgeImagePath({ ...BADGE, text }, 'svg')).not.toMatch(/[()[\]" ]/)
        expect(readQuery({ text }).get('text')).toBe(text)
    })
})

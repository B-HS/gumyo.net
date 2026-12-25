import { describe, expect, test } from 'bun:test'
import { type Badge, badgeSchema } from '@entities/badge/badge-set/badge.schema'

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

const ACCEPTED: Partial<Badge>[] = [
    { text: '', icon: '' },
    { text: 'a'.repeat(1000) },
    { iconUrl: 'https://example.com/icon.svg' },
    { iconUrl: 'http://example.com/favicon.ico' },
    { iconSize: null, fontSize: null },
    { iconSize: 500, fontSize: 8 },
    { googleFont: 'Open Sans' },
    { googleFont: 'Noto Serif' },
    { googleFont: 'a'.repeat(100) },
    { width: 1, height: 4096 },
    { css: '{"opacity": 0.9}' },
]

const REJECTED: [keyof Badge, unknown][] = [
    ['text', 'a'.repeat(1001)],
    ['icon', 'unknown'],
    ['iconUrl', 'javascript:alert(1)'],
    ['iconUrl', 'example.com/icon.svg'],
    ['iconSize', 0],
    ['iconSize', 501],
    ['font', 'Roboto'],
    ['googleFont', '나눔고딕'],
    ['googleFont', 'Open_Sans'],
    ['googleFont', 'sans-serif'],
    ['googleFont', ' Monospace '],
    ['googleFont', 'a'.repeat(101)],
    ['fontSize', 7],
    ['fontSize', 501],
    ['fontWeight', 450],
    ['color', 'red'],
    ['backgroundColor', '#fff'],
    ['width', Number.NaN],
    ['width', 0],
    ['width', 12.5],
    ['height', 4097],
    ['corner', 'round'],
    ['css', '{'],
    ['css', '[]'],
    ['css', '1'],
]

describe('badgeSchema', () => {
    test.each(ACCEPTED)('%p 를 받는다', (changes) => {
        const badge = { ...BADGE, ...changes }

        expect(badgeSchema.parse(badge)).toEqual(badge)
    })

    test.each(REJECTED)('%s 에 %p 를 받지 않는다', (field, value) => {
        const result = badgeSchema.safeParse({ ...BADGE, [field]: value })

        expect(result.error?.issues.map(({ path }) => path)).toEqual([[field]])
    })

    test('비운 숫자 칸에도 쓸 값의 범위를 알려 준다', () => {
        const result = badgeSchema.safeParse({ ...BADGE, width: Number.NaN })

        expect(result.error?.issues[0]?.message).toBe('Enter a whole number from 1 to 4096')
    })
})

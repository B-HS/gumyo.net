import { describe, expect, test } from 'bun:test'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { fitBadgeWidth } from '@features/badge/fit-badge-width/fit-badge-width'

const fit = (changes: Partial<Badge>) => fitBadgeWidth({ ...createBadgeWithId('one', 'ts', 250), ...changes })

describe('fitBadgeWidth', () => {
    test.each<[string, Partial<Badge>, number]>([
        ['시안의 기본 배지', {}, 240],
        ['한글', { text: '한글 배지', icon: '', tailwind: '' }, 160],
        ['글자만 있으면 간격이 없다', { icon: '' }, 210],
        ['아이콘만 있으면 간격이 없다', { text: ' ' }, 60],
        ['고정폭이 아닌 글꼴은 여유를 둔다', { text: '한글 배지', icon: '', tailwind: '', font: 'Pretendard' }, 160],
        ['자간을 넓히면 넓어진다', { tailwind: 'gap-2 tracking-widest' }, 290],
        ['간격이 없으면 hub 의 기본 간격이다', { tailwind: 'tracking-tighter', height: 200 }, 250],
        ['자동 크기는 높이를 따른다', { fontSize: null, iconSize: null, height: 100 }, 380],
        ['받을 수 있는 폭을 넘지 않는다', { text: 'W'.repeat(1000) }, 4096],
    ])('%s', (_name, changes, width) => {
        expect(fit(changes)).toBe(width)
    })

    test.each<[string, Partial<Badge>, Partial<Badge>]>([
        ['gap 의 임의 값', { tailwind: 'gap-[40px]' }, { tailwind: 'gap-10' }],
        ['css 의 gap', { tailwind: 'gap-2', css: '{"gap":"40px"}' }, { tailwind: 'gap-10' }],
        ['css 의 columnGap', { tailwind: 'gap-2', css: '{"gap":4,"columnGap":40}' }, { tailwind: 'gap-10' }],
        ['tracking 의 임의 값', { tailwind: 'gap-2 tracking-[0.1em]' }, { tailwind: 'gap-2 tracking-widest' }],
        ['css 의 letterSpacing', { css: '{"letterSpacing":"0.1em"}' }, { tailwind: 'gap-2 tracking-widest' }],
    ])('%s 을 같은 값의 클래스처럼 잰다', (_name, changes, sameChanges) => {
        expect(fit(changes)).toBe(fit(sameChanges))
        expect(fit(changes)).toBeGreaterThan(fit({}))
    })

    test('이름에 Mono 가 없는 고정폭 글꼴은 글자마다 같은 폭으로 잰다', () => {
        const changes = { icon: '', tailwind: '', fontSize: 40, googleFont: 'Inconsolata' }

        expect(fit({ ...changes, text: 'i'.repeat(10) })).toBe(230)
        expect(fit({ ...changes, text: 'W'.repeat(10) })).toBe(230)
        expect(fit({ ...changes, text: 'i'.repeat(10), googleFont: 'Fira Code' })).toBe(270)
    })

    test('Google 글꼴이 있으면 그 글꼴로 잰다', () => {
        expect(fit({ text: 'iiiiiiiiii', googleFont: 'Roboto' })).toBeLessThan(fit({ text: 'iiiiiiiiii' }))
    })
})

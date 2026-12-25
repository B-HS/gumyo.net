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

    test('Google 글꼴이 있으면 그 글꼴로 잰다', () => {
        expect(fit({ text: 'iiiiiiiiii', googleFont: 'Roboto' })).toBeLessThan(fit({ text: 'iiiiiiiiii' }))
    })
})

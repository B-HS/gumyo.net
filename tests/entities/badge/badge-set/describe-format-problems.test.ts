import { describe, expect, test } from 'bun:test'
import { IMAGE_FORMATS } from '@entities/badge/badge-image/badge-image-path'
import type { Badge } from '@entities/badge/badge-set/badge.schema'
import { createBadgeWithId } from '@entities/badge/badge-set/badge-set'
import { describeFormatProblems } from '@entities/badge/badge-set/describe-format-problems'

const create = (changes: Partial<Badge>) => ({ ...createBadgeWithId('one', 'ts', 250), ...changes })

const listFormats = (badge: Badge) => IMAGE_FORMATS.filter((format) => describeFormatProblems([badge], format).length > 0)

describe('describeFormatProblems', () => {
    test('배율 때문에 그려지지 않는 배지의 수를 알린다', () => {
        const wideBadge = create({ width: 1000, height: 500 })

        expect(listFormats(wideBadge)).toEqual(['png-3'])
        expect(describeFormatProblems([wideBadge, create({})], 'png-3')).toEqual([
            { kind: 'error', message: '1 badge is too large for PNG 3x because of its size or icon. Choose a smaller scale or SVG.' },
        ])
        expect(describeFormatProblems([wideBadge, wideBadge], 'png-3')[0]?.message).toStartWith('2 badges are too large for PNG 3x because of their')
    })

    test('어떤 형식으로도 그려지지 않는 배지는 따로 알린다', () => {
        const hugeBadge = create({ width: 4096, height: 4096 })

        expect(listFormats(hugeBadge)).toEqual([...IMAGE_FORMATS])
        expect(describeFormatProblems([hugeBadge], 'png-3')).toEqual([
            { kind: 'error', message: '1 badge is too large to draw. Make the badge, its text or its icon smaller.' },
        ])
        expect(describeFormatProblems([hugeBadge, hugeBadge], 'svg')[0]?.message).toStartWith(
            '2 badges are too large to draw. Make the badges, their',
        )
    })

    test('아이콘의 크기는 아이콘이 있을 때만 센다', () => {
        expect(listFormats(create({ iconSize: 472 }))).toEqual(['png-3'])
        expect(listFormats(create({ icon: '', iconUrl: 'https://example.com/a.svg', iconSize: 472 }))).toEqual(['png-3'])
        expect(listFormats(create({ icon: '', iconSize: 472 }))).toEqual([])
    })

    test.each([{ tailwind: 'border border-dashed' }, { css: '{"border":"1px dashed red"}' }])(
        '점선은 PNG 2배와 3배에서만 안내한다: %p',
        (changes) => {
            expect(listFormats(create(changes))).toEqual(['png-2', 'png-3'])
            expect(describeFormatProblems([create(changes)], 'png-2')[0]?.kind).toBe('advice')
        },
    )

    test.each([
        { tailwind: 'bg-conic from-red-500' },
        { tailwind: 'bg-[conic-gradient(red,blue)]' },
        { css: '{"backgroundImage":"repeating-conic-gradient(red, blue 10%)"}' },
    ])('원뿔은 SVG 에서만 안내한다: %p', (changes) => {
        expect(listFormats(create(changes))).toEqual(['svg'])
    })

    test('글자나 다른 낱말의 일부에는 안내하지 않는다', () => {
        expect(listFormats(create({ text: 'dashed conic', tailwind: 'iconic' }))).toEqual([])
    })
})

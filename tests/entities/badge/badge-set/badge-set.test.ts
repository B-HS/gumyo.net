import { describe, expect, test } from 'bun:test'
import { badgeSchema } from '@entities/badge/badge-set/badge.schema'
import {
    applySizeToAll,
    createBadge,
    createBadgeWithId,
    duplicateBadge,
    getNearestFontWeight,
    moveBadge,
    removeBadge,
    updateBadge,
} from '@entities/badge/badge-set/badge-set'
import { STARTER_BADGES } from '@entities/badge/badge-set/starter-badges.constant'

const BADGES = ['ts', 'js', 'react'].map((icon) => createBadgeWithId(icon, icon, 150))

const listIds = (badges: readonly { id: string }[]) => badges.map(({ id }) => id)

describe('createBadge', () => {
    test('아이콘의 이름과 색으로 만들고 id 가 저마다 다르다', () => {
        const badge = createBadge('docker', 180)

        expect(badge).toMatchObject({
            text: 'Docker',
            icon: 'docker',
            backgroundColor: '#2496ed',
            color: '#ffffff',
            width: 180,
            height: 50,
            fontWeight: 600,
        })
        expect(badgeSchema.safeParse(badge).success).toBe(true)
        expect(createBadge('docker', 180).id).not.toBe(badge.id)
    })

    test('높이, 모서리, 굵기만 고른 배지를 따르고 글꼴에 없는 굵기는 가까운 것으로 바꾼다', () => {
        const base = { ...createBadge('ts', 250), height: 40, corner: 'pill', fontWeight: 900, text: '다른 글자' } as const

        expect(createBadge('js', 200, base)).toMatchObject({ text: 'JavaScript', width: 200, height: 40, corner: 'pill', fontWeight: 800 })
    })
})

test('시작 묶음은 스키마에 맞고 id 와 폭이 고정이다', () => {
    expect(STARTER_BADGES.every((badge) => badgeSchema.safeParse(badge).success)).toBe(true)
    expect(STARTER_BADGES.map(({ id, text, width }) => [id, text, width])).toEqual([
        ['starter-ts', 'TypeScript', 250],
        ['starter-js', 'JavaScript', 250],
        ['starter-react', 'React', 150],
        ['starter-svelte', 'Svelte', 170],
        ['starter-next', 'Next', 150],
        ['starter-docker', 'Docker', 180],
    ])
})

describe('묶음 바꾸기', () => {
    test('고치고 지우는 것은 그 배지만 바꾼다', () => {
        expect(updateBadge(BADGES, 'js', { text: 'JS' }).map(({ text }) => text)).toEqual(['TypeScript', 'JS', 'React'])
        expect(listIds(removeBadge(BADGES, 'js'))).toEqual(['ts', 'react'])
        expect(listIds(BADGES)).toEqual(['ts', 'js', 'react'])
    })

    test('복제는 바로 뒤에 새 id 로 넣는다', () => {
        const badges = duplicateBadge(BADGES, 'ts', 'copy')

        expect(listIds(badges)).toEqual(['ts', 'copy', 'js', 'react'])
        expect(badges[1]).toEqual({ ...badges[0], id: 'copy' })
        expect(new Set(listIds(duplicateBadge(BADGES, 'ts'))).size).toBe(4)
    })

    test.each([
        ['ts', 1, ['js', 'ts', 'react']],
        ['react', -1, ['ts', 'react', 'js']],
        ['ts', -1, ['ts', 'js', 'react']],
        ['react', 1, ['ts', 'js', 'react']],
        ['none', 1, ['ts', 'js', 'react']],
    ] as const)('%s 를 %d 만큼 옮긴다', (id, step, ids) => {
        expect(listIds(moveBadge(BADGES, id, step))).toEqual([...ids])
    })

    test('크기를 모두에 적용해도 폭은 그대로다', () => {
        const badges = applySizeToAll(updateBadge(BADGES, 'js', { font: 'Inter', width: 300, height: 30, corner: 'square', fontWeight: 900 }), 'js')

        expect(badges.map(({ width, height, corner, fontWeight }) => [width, height, corner, fontWeight])).toEqual([
            [150, 30, 'square', 800],
            [300, 30, 'square', 900],
            [150, 30, 'square', 800],
        ])
    })
})

test('Google 글꼴의 굵기는 바꾸지 않는다', () => {
    expect(getNearestFontWeight(900, { font: 'JetBrains Mono', googleFont: 'Roboto' })).toBe(900)
})

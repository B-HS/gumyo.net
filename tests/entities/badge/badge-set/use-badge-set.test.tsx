import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { act, renderHook } from '@testing-library/react'
import { createBadgeWithId, removeBadge, updateBadge } from '@entities/badge/badge-set/badge-set'
import { STARTER_BADGES } from '@entities/badge/badge-set/starter-badges.constant'
import { useBadgeSet } from '@entities/badge/badge-set/use-badge-set'
import { removeStoredValue } from '@shared/hooks/use-stored-value'

const STORAGE_KEY = 'badge:set:v1'
const BADGE = createBadgeWithId('one', 'docker', 180)

const browserStorage = window.localStorage

const replaceStorage = (getStorage: () => unknown) => Object.defineProperty(window, 'localStorage', { configurable: true, get: getStorage })

const store = (badges: readonly unknown[], version = 1) => browserStorage.setItem(STORAGE_KEY, JSON.stringify({ version, badges }))

const render = () => renderHook(useBadgeSet).result

beforeEach(() => {
    browserStorage.clear()
    removeStoredValue(STORAGE_KEY)
})

afterEach(() => {
    replaceStorage(() => browserStorage)
})

describe('저장된 묶음 읽기', () => {
    test('처음 온 사람은 시작 묶음이다', () => {
        expect(render().current).toMatchObject({ badges: STARTER_BADGES, isReady: true, isStarter: true })
    })

    test('hydration 이 끝나기 전에는 준비되지 않았다고 알린다', () => {
        store([BADGE])
        const values: unknown[] = []
        renderHook(
            () => {
                const { isReady, badges } = useBadgeSet()
                values.push([isReady, badges.length])
            },
            { hydrate: true },
        )

        expect(values).toEqual([
            [false, STARTER_BADGES.length],
            [true, 1],
        ])
    })

    test('틀린 배지만 버린다', () => {
        store([BADGE, { ...BADGE, id: 'two', width: 0 }, null])

        expect(render().current).toMatchObject({ badges: [BADGE], isStarter: false })
    })

    test('빈 묶음은 빈 채로 둔다', () => {
        store([])

        expect(render().current).toMatchObject({ badges: [], isStarter: false })
    })

    test.each(['{', 'null', '[]', '{"version":2,"badges":[]}'])('통째로 읽지 못하는 %p 는 시작 묶음이다', (value) => {
        browserStorage.setItem(STORAGE_KEY, value)

        expect(render().current.badges).toEqual(STARTER_BADGES)
    })
})

describe('묶음 바꾸기', () => {
    test('저장하고 다시 읽어도 남고 되돌리면 시작 묶음으로 본다', () => {
        const result = render()
        act(() => result.current.changeBadges((badges) => updateBadge(badges, 'starter-ts', { text: 'TS' })))

        expect(result.current.isStarter).toBe(false)
        expect(render().current.badges[0]?.text).toBe('TS')

        act(() => result.current.changeBadges((badges) => updateBadge(badges, 'starter-ts', { text: 'TypeScript' })))
        expect(result.current.isStarter).toBe(true)
    })

    test('처음으로 돌아가면 저장한 값을 지운다', () => {
        store([BADGE])
        const result = render()
        act(result.current.startOver)

        expect(result.current).toMatchObject({ badges: STARTER_BADGES, isStarter: true })
        expect(browserStorage.getItem(STORAGE_KEY)).toBeNull()
    })

    test('다른 탭에서 고친 배지를 덮지 않는다', () => {
        store([BADGE])
        const result = render()
        store([
            { ...BADGE, text: '다른 탭' },
            { ...BADGE, id: 'two' },
        ])
        act(() => result.current.changeBadges((badges) => removeBadge(badges, 'two')))

        expect(result.current.badges).toEqual([{ ...BADGE, text: '다른 탭' }])
    })

    test('다른 탭의 변경을 따라간다', () => {
        const result = render()
        store([BADGE])
        act(() => window.dispatchEvent(new StorageEvent('storage', { key: STORAGE_KEY })))

        expect(result.current.badges).toEqual([BADGE])
    })

    test('저장소를 쓸 수 없어도 창을 닫을 때까지 남는다', () => {
        replaceStorage(() => {
            throw new DOMException('저장할 수 없다')
        })
        const result = render()
        act(() => result.current.changeBadges((badges) => badges.slice(0, 2)))
        act(() => result.current.changeBadges((badges) => badges.slice(0, 1)))

        expect(result.current.badges).toHaveLength(1)
        act(result.current.startOver)
        expect(result.current.isStarter).toBe(true)
    })
})

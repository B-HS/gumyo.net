import { afterEach, beforeEach, describe, expect, test } from 'bun:test'
import { isSidebarCollapsed, writeSidebarState } from '@shared/lib/sidebar-state-cookie'
import { writeBrowserCookie } from '@shared/lib/write-browser-cookie'

const COOKIE_NAME = 'test_sidebar_state'

const readCookie = () =>
    document.cookie
        .split('; ')
        .find((cookie) => cookie.startsWith(`${COOKIE_NAME}=`))
        ?.slice(COOKIE_NAME.length + 1)

afterEach(() => writeBrowserCookie(COOKIE_NAME, '', 0))

describe('사이드바 상태 쿠키', () => {
    test('쓴 상태를 그대로 읽는다', () => {
        writeSidebarState(COOKIE_NAME, true)
        expect(readCookie()).toBe('collapsed')
        expect(isSidebarCollapsed(readCookie())).toBe(true)

        writeSidebarState(COOKIE_NAME, false)
        expect(readCookie()).toBe('expanded')
        expect(isSidebarCollapsed(readCookie())).toBe(false)
    })

    test('값이 없거나 옛 값이면 펼친 상태다', () => {
        expect([undefined, '', 'true', 'false'].map(isSidebarCollapsed)).toEqual(Array(4).fill(false))
    })

    describe('유효 기간', () => {
        const written: string[] = []

        beforeEach(() => {
            Object.defineProperty(document, 'cookie', { configurable: true, set: (value: string) => written.push(value) })
        })

        afterEach(() => {
            Reflect.deleteProperty(document, 'cookie')
            written.length = 0
        })

        test('7일 동안 남는다', () => {
            writeSidebarState(COOKIE_NAME, true)

            expect(written).toEqual([`${COOKIE_NAME}=collapsed; Path=/; Max-Age=604800; SameSite=Lax`])
        })
    })
})

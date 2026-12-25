import { describe, expect, test } from 'bun:test'
import { CONSOLE_MENUS } from '@shared/gumyo/constants/console-menu'
import { findConsoleLocation, listVisibleMenus } from '@shared/gumyo/lib/console-location'

const READ = ['read']
const EDITOR = { dashboard: READ, post: READ, comment: READ, taxonomy: READ, image: READ, site: READ, message: READ }
const OPERATOR = { 'dashboard': READ, 'log': READ, 'device-key': READ, 'metrics': READ, 'weather': READ }

describe('findConsoleLocation', () => {
    test.each([
        ['/admin', '현황', '/admin'],
        ['/admin/users/user-1', '사용자', '/admin/users'],
        ['/admin/sessions', '사용자', '/admin/sessions'],
        ['/admin/messages/follows', '메시지', '/admin/messages/follows'],
        ['/admin/messages/12', '메시지', '/admin/messages'],
        ['/admin/logs/requests/7', '로그', '/admin/logs/requests'],
        ['/admin/metrics/tokens', '로그', '/admin/metrics/tokens'],
    ])('%s 는 %s 메뉴의 %s 탭이다', (pathname, menuLabel, href) => {
        const location = findConsoleLocation('admin', pathname)

        expect(location?.menu.label).toBe(menuLabel)
        expect(location?.tab.href).toBe(href)
    })

    test.each(['/admin/unknown', '/admin/usersx', '/manage'])('%s 는 관리 화면의 탭이 아니다', (pathname) => {
        expect(findConsoleLocation('admin', pathname)).toBeNull()
    })
})

describe('listVisibleMenus', () => {
    const listLabels = (permissions: Record<string, string[]>) => listVisibleMenus('admin', permissions).map(({ label }) => label)

    test('볼 수 있는 탭이 없는 메뉴를 뺀다', () => {
        expect(listLabels(EDITOR)).toEqual(['현황', '블로그', '메시지'])
        expect(listLabels(OPERATOR)).toEqual(['현황', '날씨', '로그'])
        expect(listLabels({})).toEqual([])
    })

    test('메뉴의 주소는 볼 수 있는 첫 탭이다', () => {
        const [users] = listVisibleMenus('admin', { session: ['list'] })

        expect(users).toMatchObject({ label: '사용자', href: '/admin/sessions' })
        expect(users?.tabs).toHaveLength(1)
    })

    test('내 화면은 권한과 관계없이 모두 보인다', () => {
        expect(listVisibleMenus('manage', {})).toHaveLength(CONSOLE_MENUS.manage.length)
    })
})
